import logging
from typing import Dict, Any, Optional
from agents.base_agent.agent import BaseAgent

logger = logging.getLogger(__name__)

class FabricAdvisorAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Fabric Engineer",
            category="fabric",
            rag_pipeline=rag_pipeline
        )

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info(f"[FabricAdvisorAgent] Advising on: {query}")
        # The base agent uses the central RAG pipeline with "fabric" category filter.
        # This matches the user's requirement.
        return super().answer(query, session_id=session_id)
