from agents.base_agent.agent import BaseAgent

class FabricAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Textile and Fabric Engineer",
            category="fabric",
            rag_pipeline=rag_pipeline
        )