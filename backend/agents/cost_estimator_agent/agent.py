from agents.base_agent.agent import BaseAgent

class CostEstimatorAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Cost Estimator and Financial Analyst",
            category="costs",
            rag_pipeline=rag_pipeline
        )
