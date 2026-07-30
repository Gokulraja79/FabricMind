import logging
from typing import Dict, Any, Optional, List
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser, StrOutputParser
from pydantic import BaseModel, Field

from knowledge.llm import get_llm
from knowledge.rag import GarmentRAG

from agents.capability_agent.agent import CapabilityAgent
from agents.evidence_agent.agent import EvidenceAgent
from agents.fabric_agent.agent import FabricAgent
from agents.fabric_recommendation_agent.agent import FabricRecommendationAgent
from agents.cost_estimator_agent.agent import CostEstimatorAgent
from agents.manufacturer_agent.agent import ManufacturerAgent
from agents.quality_agent.agent import QualityAgent
from agents.supplier_agent.agent import SupplierAgent

logger = logging.getLogger(__name__)

class RouteResponse(BaseModel):
    agents: List[str] = Field(description="The list of specialized agents needed to handle different parts of the query")
    reasoning: str = Field(description="Why these agents were selected and how they should be combined")

class MultiAgentManager:
    """
    Orchestrator Agent that intelligently routes user queries to one or more appropriate specialized agents,
    then combines their outputs into a single cohesive response.
    """
    def __init__(self):
        self.llm = get_llm()
        
        # Instantiate a single RAG pipeline to prevent memory overload
        self.shared_rag = GarmentRAG(top_k=5)
        
        # Instantiate domain agents sharing the single RAG pipeline
        self.domain_agents = {
            "fabric_agent": FabricAgent(self.shared_rag),
            "fabric_recommendation_agent": FabricRecommendationAgent(self.shared_rag),
            "cost_estimator_agent": CostEstimatorAgent(self.shared_rag),
            "supplier_agent": SupplierAgent(self.shared_rag),
            "manufacturer_agent": ManufacturerAgent(self.shared_rag),
            "quality_agent": QualityAgent(self.shared_rag),
            "capability_agent": CapabilityAgent(self.shared_rag),
            "evidence_agent": EvidenceAgent(self.shared_rag),
        }
        
        # Fallback RAG pipeline for generic questions not strictly fitting the domain agents
        self.fallback_rag = self.shared_rag
        
        self.route_prompt = ChatPromptTemplate.from_messages([
            ("system", f"""You are the Orchestrator Agent for GarmentIQ.
Your job is to analyze the user's query and decide which specialized agents are needed to answer it.
You can select ONE or MORE agents if the query has multiple parts (e.g. asking about both fabric choice and cost or manufacturing).
Available agents:
{", ".join(list(self.domain_agents.keys()) + ["generic_knowledge_agent"])}

Agent Descriptions:
- fabric_recommendation_agent: Suggests suitable fabrics based on garment type, season, cost, comfort, durability, stretchability, and moisture absorption.
- cost_estimator_agent: Garment manufacturing cost estimates, budgeting, unit costs, stitching, printing, packing cost factors.

- fabric_agent: General questions about fabric, fiber, wool, cotton, weaving, knitting.
- supplier_agent: Supplier and raw material sourcing questions.
- manufacturer_agent: Garment manufacturer and production facility questions.
- quality_agent: Defects, inspection reports, quality standards (e.g. AQL).
- capability_agent: Machinery, production volumes, technical capabilities.
- evidence_agent: Certifications (GOTS, OEKO-TEX), compliance, and audit evidence.
- generic_knowledge_agent: General inquiries or anything that doesn't fit above.

Return the result as JSON matching this schema:
{{
    "agents": ["agent_name_1", "agent_name_2"],
    "reasoning": "reasoning for selecting these agents"
}}
"""),
            ("human", "{query}")
        ])

        self.combine_prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the Orchestrator Agent for GarmentIQ.
Your job is to combine the outputs from multiple specialized domain agents into a single, cohesive, comprehensive, and well-structured response to the user's query.

User Query: {query}

Here are the responses from the specialized agents:
{agent_responses}

Synthesize these responses into a single cohesive response. Address all aspects of the user's query. Maintain the expert tone, merge any redundant information smoothly, and present the final answer clearly with sections or bullet points if appropriate. Mention which agent contributed to each part.
"""),
            ("human", "Combine the responses.")
        ])

    def route_query(self, query: str) -> List[str]:
        chain = self.route_prompt | self.llm | JsonOutputParser(pydantic_object=RouteResponse)
        try:
            response = chain.invoke({"query": query})
            agents = response.get("agents", ["generic_knowledge_agent"])
            if not isinstance(agents, list):
                agents = [agents]
            
            # Filter valid agents
            valid_agents = []
            for agent in agents:
                if agent in self.domain_agents or agent == "generic_knowledge_agent":
                    valid_agents.append(agent)
            
            if not valid_agents:
                valid_agents = ["generic_knowledge_agent"]
                
            logger.info(f"Routed query to {valid_agents}. Reasoning: {response.get('reasoning')}")
            return valid_agents
        except Exception as e:
            logger.error(f"Routing failed, defaulting to generic_knowledge_agent: {e}")
            return ["generic_knowledge_agent"]

    def process(self, query: str, session_id: Optional[str] = None, orchestration_mode: str = "orchestrator") -> Dict[str, Any]:
        """
        Process the query by routing it to the appropriate specialized agents, 
        running them, and combining their outputs.
        """
        selected_agents = self.route_query(query)
        
        if orchestration_mode == "single" and selected_agents:
            agent_name = selected_agents[0]
            if agent_name in self.domain_agents:
                selected_agent = self.domain_agents[agent_name]
                result = selected_agent.answer(query, session_id=session_id)
                result["agents_invoked"] = [agent_name]
                result["individual_responses"] = {agent_name: result["answer"]}
                return result
            else:
                result = self.fallback_rag.answer(query, session_id=session_id)
                result["answer"] = "**[Generic Knowledge Agent]**\n\n" + result["answer"]
                result["agents_invoked"] = ["generic_knowledge_agent"]
                result["individual_responses"] = {"generic_knowledge_agent": result["answer"]}
                return result

        # If it's just generic knowledge agent, call fallback RAG directly
        if len(selected_agents) == 1 and selected_agents[0] == "generic_knowledge_agent":
            result = self.fallback_rag.answer(query, session_id=session_id)
            result["answer"] = "**[Generic Knowledge Agent]**\n\n" + result["answer"]
            result["agents_invoked"] = ["generic_knowledge_agent"]
            result["individual_responses"] = {"generic_knowledge_agent": result["answer"]}
            return result


        agent_results = []
        combined_chunks = []
        combined_sources = []
        combined_metadata = []
        confidence_scores = []

        for agent_name in selected_agents:
            if agent_name in self.domain_agents:
                # We can call the agent's answer method. Note that this might log history for each sub-agent
                res = self.domain_agents[agent_name].answer(query, session_id=None)
                agent_results.append({
                    "agent": agent_name,
                    "role": self.domain_agents[agent_name].role,
                    "answer": res["answer"]
                })
                combined_chunks.extend(res.get("retrieved_chunks", []))
                combined_sources.extend(res.get("sources", []))
                combined_metadata.extend(res.get("metadata", []))
                confidence_scores.append(res.get("confidence_score", 0.0))

        if not agent_results:
            # Fallback
            result = self.fallback_rag.answer(query, session_id=session_id)
            result["answer"] = "**[Generic Knowledge Agent]**\n\n" + result["answer"]
            result["agents_invoked"] = ["generic_knowledge_agent"]
            result["individual_responses"] = {"generic_knowledge_agent": result["answer"]}
            return result

        # Synthesize answers
        formatted_responses = ""
        for res in agent_results:
            formatted_responses += f"--- Response from {res['role']} Agent ---\n{res['answer']}\n\n"

        combine_chain = self.combine_prompt | self.llm | StrOutputParser()
        try:
            combined_answer = combine_chain.invoke({
                "query": query,
                "agent_responses": formatted_responses
            })
        except Exception as e:
            logger.error(f"Synthesis failed: {e}")
            combined_answer = "\n\n".join([res["answer"] for res in agent_results])

        # Deduplicate sources and metadata
        unique_sources = list(set(combined_sources))
        
        # Calculate average confidence score
        avg_confidence = sum(confidence_scores) / len(confidence_scores) if confidence_scores else 0.0

        # Register final synthesized answer to session history if needed
        from memory.conversation_memory import memory_manager
        if session_id:
            memory_manager.add_user_message(session_id, query)
            memory_manager.add_ai_message(session_id, combined_answer)

        return {
            "answer": combined_answer,
            "confidence_score": float(avg_confidence),
            "sources": unique_sources,
            "metadata": combined_metadata,
            "retrieved_chunks": combined_chunks,
            "agents_invoked": selected_agents,
            "individual_responses": {res["agent"]: res["answer"] for res in agent_results}
        }



