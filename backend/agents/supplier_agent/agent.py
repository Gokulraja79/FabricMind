from agents.base_agent.agent import BaseAgent

class SupplierAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Raw Material Sourcing Expert",
            category="supplier",
            rag_pipeline=rag_pipeline
        )