import logging
from typing import Dict, Any, Optional
from knowledge.rag import GarmentRAG

logger = logging.getLogger(__name__)

class BaseAgent:
    """
    Base Agent class that uses the central GarmentRAG pipeline 
    but injects specialized roles and category filters.
    """
    def __init__(self, role: str, category: str, rag_pipeline: GarmentRAG):
        self.role = role
        self.category = category
        self.rag_pipeline = rag_pipeline
        
    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info(f"[{self.role}] Processing query: {query}")
        
        # We apply the category filter specific to this agent
        filter_dict = {"category": self.category.lower()}
        
        # We process using the core RAG pipeline which handles memory, retrieval, and LLM invocation
        result = self.rag_pipeline.answer(query, session_id=session_id, filter_dict=filter_dict)
        
        # Prefix the answer to show which agent responded
        agent_name_formatted = self.role.title()
        result["answer"] = f"**[{agent_name_formatted} Agent]**\n\n" + result["answer"]
        
        return result