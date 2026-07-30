import logging
import time
from typing import Dict, Any, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser, StrOutputParser
from pydantic import BaseModel, Field

from knowledge.llm import get_llm
from knowledge.rag import GarmentRAG

from agents.fabric_recommendation_agent import FabricRecommendationAgent
from agents.fabric_compare_agent import FabricCompareAgent
from agents.defect_detection_agent import DefectDetectionAgent
from agents.cost_estimation_agent import CostEstimationAgent
from agents.fabric_advisor_agent import FabricAdvisorAgent
from agents.knowledge_chat_agent import KnowledgeChatAgent
from agents.nearby_shop_agent import NearbyShopAgent
from agents.manufacturer_intelligence_agent import ManufacturerIntelligenceAgent

logger = logging.getLogger(__name__)

class RoutingDecision(BaseModel):
    selected_agent: str = Field(description="The key name of the selected agent (e.g. fabric_recommendation_agent, fabric_compare_agent, defect_detection_agent, cost_estimation_agent, fabric_advisor_agent, knowledge_chat_agent, nearby_shop_agent)")
    confidence: float = Field(description="The routing confidence score between 0.0 and 1.0")

class Orchestrator:
    """
    Manager/Orchestrator Agent that intelligently understands the user's intent,
    routes the request to the correct specialized agent, and gathers the response.
    """
    def __init__(self):
        self.llm = get_llm()
        self.shared_rag = GarmentRAG(top_k=5)
        
        # Instantiate the modular specialized agents
        self.agents: Dict[str, Any] = {
            "fabric_recommendation_agent": FabricRecommendationAgent(self.shared_rag),
            "fabric_compare_agent": FabricCompareAgent(self.shared_rag),
            "defect_detection_agent": DefectDetectionAgent(self.shared_rag),
            "cost_estimation_agent": CostEstimationAgent(self.shared_rag),
            "fabric_advisor_agent": FabricAdvisorAgent(self.shared_rag),
            "knowledge_chat_agent": KnowledgeChatAgent(self.shared_rag),
            "nearby_shop_agent": NearbyShopAgent(),
        }
        self.manufacturer_agent = ManufacturerIntelligenceAgent()
        
        self.classification_prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the Router/Intent Classifier for the GarmentIQ Agentic system.
Analyze the user's query and classify it into EXACTLY ONE of the following specialized agents:

1. fabric_recommendation_agent: Recommends fabrics based on occasion, budget, season, climate, comfort, usage. (e.g. "Suggest fabric for wedding", "fabric recommendation for summer shirts")
2. fabric_compare_agent: Compares two or more fabrics (e.g. "Cotton vs Linen", "Compare silk and rayon", "Difference between cotton and polyester")
3. defect_detection_agent: Handles uploaded fabric images or fabric defect detection requests. (e.g. "Analyze sample image 001-003.png for defects", "detect defects in uploaded file")
4. cost_estimation_agent: Estimates manufacturing costs or batch pricing. (e.g. "Estimate cost for 500 Cotton T-Shirts", "how much to stitch 200 uniforms")
5. fabric_advisor_agent: Answers general expert textile questions, specifications like GSM, Yarn count, woven vs knitted, fabric care. (e.g. "What is GSM?", "Explain yarn count", "How to care for satin")
6. knowledge_chat_agent: General RAG queries about textile industry standards, compliance, certifications, reports. (e.g. "Explain OEKO-TEX certification", "What is GOTS standard?")

Return the result as JSON matching this schema:
{{
    "selected_agent": "fabric_recommendation_agent | fabric_compare_agent | defect_detection_agent | cost_estimation_agent | fabric_advisor_agent | knowledge_chat_agent",
    "confidence": 0.95
}}
"""),
            ("human", "{query}")
        ])

    def classify_intent(self, query: str) -> RoutingDecision:
        # Heuristics for extremely fast routing if we match common patterns (saves LLM call time)
        query_lower = query.lower()
        if "vs" in query_lower or "versus" in query_lower or "compare" in query_lower:
            return RoutingDecision(selected_agent="fabric_compare_agent", confidence=1.0)
        if "defect" in query_lower or "anomaly" in query_lower or ".png" in query_lower:
            return RoutingDecision(selected_agent="defect_detection_agent", confidence=1.0)
        if "cost" in query_lower or "estimate" in query_lower or "pricing" in query_lower or "stitch" in query_lower:
            return RoutingDecision(selected_agent="cost_estimation_agent", confidence=1.0)
        if any(kw in query_lower for kw in ["nearby", "near me", "shop", "store", "locate", "find shop", "where to buy", "textile market", "fabric market", "showroom"]):
            return RoutingDecision(selected_agent="nearby_shop_agent", confidence=1.0)

        chain = self.classification_prompt | self.llm | JsonOutputParser(pydantic_object=RoutingDecision)
        try:
            result = chain.invoke({"query": query})
            return RoutingDecision(**result)
        except Exception as e:
            logger.error(f"Routing classification failed: {e}. Defaulting to knowledge_chat_agent.")
            return RoutingDecision(selected_agent="knowledge_chat_agent", confidence=0.5)

    def process(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        start_time = time.time()
        
        # Route logic
        routing = self.classify_intent(query)
        selected_agent_key = routing.selected_agent
        
        if selected_agent_key not in self.agents:
            selected_agent_key = "knowledge_chat_agent"
            
        agent = self.agents[selected_agent_key]
        logger.info(f"Orchestrator routing to: {selected_agent_key} with confidence: {routing.confidence}")
        
        # NearbyShopAgent uses find_shops() not answer() — handle differently
        if selected_agent_key == "nearby_shop_agent":
            # Use default Tirupur location when called from chat (no GPS available)
            result = agent.find_shops(lat=11.1085, lon=77.3411, radius_km=5.0, fabric_query=query)
            shops = result.get("shops", [])
            shop_lines = "\n".join(
                f"- **{s['name']}** ({s['distance_km']} km) — ⭐{s['rating']} — {', '.join(s['fabric_types'])}"
                for s in shops[:5]
            )
            answer = f"{result.get('summary', '')}\n\n**Nearby Shops (top 5):**\n{shop_lines}\n\n➡️ Visit the **[Nearby Shops](/nearby-shops)** page for the full interactive map experience."
            result["answer"] = answer
            result["confidence_score"] = 0.95
            result["sources"] = []
            result["metadata"] = []
            result["retrieved_chunks"] = []
        else:
            # Forward and collect response
            result = agent.answer(query, session_id=session_id)
            
            # Feature: Manufacturer Intelligence Agent Integration
            # If the fabric recommendation agent was invoked, chain it to the manufacturer intelligence agent
            if selected_agent_key == "fabric_recommendation_agent":
                # Extract the recommended fabric using a simple LLM call or heuristic parsing
                # Since the output format is `Output:\n[Fabric Name]\n\nReason:`, we can parse it easily
                answer_text = result.get("answer", "")
                fabric_name = ""
                if "Output:" in answer_text and "Reason:" in answer_text:
                    try:
                        fabric_part = answer_text.split("Output:")[1].split("Reason:")[0].strip()
                        # Clean up formatting artifacts like [ ] or ** **
                        fabric_name = fabric_part.replace("[", "").replace("]", "").replace("**", "").strip()
                    except Exception:
                        pass
                
                if fabric_name:
                    logger.info(f"Orchestrator identified recommended fabric: {fabric_name}. Invoking Manufacturer Intelligence.")
                    mfg_result = self.manufacturer_agent.answer(fabric_name)
                    
                    # Merge answers
                    result["answer"] += "\n\n---\n\n" + mfg_result["answer"]
                    
                    # Attach manufacturer cards to the response
                    result["manufacturer_cards"] = mfg_result.get("manufacturer_cards", [])
                    
                    # Optional: We could also add manufacturer agent to invoked list, handled below
                    
        processing_time = round(time.time() - start_time, 2)
        
        # Structure unified response
        unified_response = {
            "answer": result.get("answer", ""),
            "confidence_score": float(result.get("confidence_score", routing.confidence)),
            "sources": result.get("sources", []),
            "metadata": result.get("metadata", []),
            "retrieved_chunks": result.get("retrieved_chunks", []),
            "agents_invoked": [selected_agent_key, "manufacturer_intelligence_agent"] if "manufacturer_cards" in result else [selected_agent_key],
            "processing_time": processing_time,
            "individual_responses": {selected_agent_key: result.get("answer", "")}
        }
        
        # Copy comparison meta, defect info, and cost details to base level if present
        for key in ["comparison_table", "overall_winner", "recommendation", "best_for", "fabric_a", "fabric_b", "fabric_a_meta", "fabric_b_meta", "defect_info", "cost_breakdown", "manufacturer_cards"]:
            if key in result:
                unified_response[key] = result[key]
                
        # Register history if memory manager is active
        if session_id:
            from memory.conversation_memory import memory_manager
            memory_manager.add_user_message(session_id, query)
            memory_manager.add_ai_message(session_id, unified_response["answer"])

        return unified_response
