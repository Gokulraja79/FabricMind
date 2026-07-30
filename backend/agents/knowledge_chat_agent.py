import logging
from typing import Dict, Any, Optional
from agents.base_agent.agent import BaseAgent

logger = logging.getLogger(__name__)

class KnowledgeChatAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Knowledge Assistant",
            category="", # empty category means searching all sources without restriction
            rag_pipeline=rag_pipeline
        )

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info(f"[KnowledgeChatAgent] Answering query: {query}")
        return super().answer(query, session_id=session_id)
