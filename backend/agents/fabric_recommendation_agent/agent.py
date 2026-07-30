from agents.base_agent.agent import BaseAgent
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from typing import Dict, Any, Optional

class FabricRecommendationAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Fabric Recommendation Specialist",
            category="fabric",
            rag_pipeline=rag_pipeline
        )
        self.llm = rag_pipeline.llm
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the Fabric Recommendation Agent for GarmentIQ.
Your role is to suggest the most suitable fabrics based on the user's requirements.

You evaluate and match fabrics based on these 7 key factors:
1. **Garment Type** – What the fabric will be used to make (e.g., T-shirt, jeans, evening gown, sportswear)
2. **Season** – Weather/climate suitability (Summer, Winter, All Season, etc.)
3. **Cost** – Budget constraints (Low / Medium / High price range)
4. **Comfort** – Softness, feel against skin, breathability for all-day wear
5. **Durability** – Resistance to wear, tearing, washing, and long-term use
6. **Stretchability** – Degree of stretch and elasticity needed for the garment
7. **Moisture Absorption** – Ability to absorb or wick away sweat and moisture

Use the following retrieved context to make your recommendation:
{context}

You MUST structure your response EXACTLY in the following format (do not include conversational text):
Output:
[Fabric Name or Fabric Blend]

Reason:
• [Point 1: Comfort & feel — softness, texture, skin-friendliness]
• [Point 2: Performance — stretchability, moisture absorption/wicking, breathability]
• [Point 3: Durability & season suitability — how it holds up, when to use it]
• [Point 4: Cost & practical notes — price range in Rupees (INR), care instructions, eco-credentials if relevant]
All prices/costs MUST be mentioned in Rupees (INR) rather than dollars ($).
"""),
            ("human", "{query}")
        ])

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        # Retrieve context from the RAG pipeline's retriever
        search_results = self.rag_pipeline.retriever_wrapper.search(
            query=query, 
            filter_dict={"category": "fabric"}
        )
        
        context_str = "\n\n".join(res["content"] for res in search_results) if search_results else "No relevant context found."
        
        chain = self.prompt | self.llm | StrOutputParser()
        answer = chain.invoke({
            "context": context_str,
            "query": query
        })
        
        # Prefix the answer for display representation
        formatted_answer = f"**[Fabric Recommendation Specialist Agent]**\n\n{answer}"
        
        top_score = search_results[0]["similarity_score"] if search_results else 0.0
        sources = list(set([res["metadata"].get("source", "Unknown") for res in search_results]))
        metadata_list = [res["metadata"] for res in search_results]
        chunks = [res["content"] for res in search_results]

        return {
            "answer": formatted_answer,
            "confidence_score": float(top_score),
            "sources": sources,
            "metadata": metadata_list,
            "retrieved_chunks": chunks
        }

