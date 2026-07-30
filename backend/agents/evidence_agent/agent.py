from agents.base_agent.agent import BaseAgent

class EvidenceAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Certification and Evidence Expert",
            category="evidence",
            rag_pipeline=rag_pipeline
        )