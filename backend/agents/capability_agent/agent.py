from agents.base_agent.agent import BaseAgent

class CapabilityAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Production Capability Expert",
            category="capability",
            rag_pipeline=rag_pipeline
        )