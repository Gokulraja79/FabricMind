from agents.base_agent.agent import BaseAgent

class ManufacturerAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Garment Manufacturing Specialist",
            category="manufacturer",
            rag_pipeline=rag_pipeline
        )