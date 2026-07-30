from agents.base_agent.agent import BaseAgent

class QualityAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Quality Inspection Expert",
            category="quality",
            rag_pipeline=rag_pipeline
        )