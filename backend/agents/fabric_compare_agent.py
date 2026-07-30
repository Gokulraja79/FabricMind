import logging
import re
from typing import Dict, Any, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from agents.base_agent.agent import BaseAgent
from agents.fabric_comparison_agent.agent import load_comparison_dataset, FabricComparisonAgent as OldFabricComparisonAgent

logger = logging.getLogger(__name__)

class FabricCompareAgent(BaseAgent):
    """
    Agent specializing in comparing two or more fabrics.
    """
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Fabric Comparison Specialist",
            category="fabric",
            rag_pipeline=rag_pipeline
        )
        self.old_agent = OldFabricComparisonAgent(rag_pipeline)

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info(f"[FabricCompareAgent] Comparing fabrics for query: {query}")
        
        # Parse comparison query using regular expressions
        vs_pattern = re.compile(
            r"(?:compare\s+)?([a-zA-Z\s\-]+?)\s+(?:vs\.?|versus|and|compared to|against)\s+([a-zA-Z\s\-]+?)(?:\s+for|\s+when|$|\?|\.)",
            re.IGNORECASE
        )
        match = vs_pattern.search(query)
        if match:
            fabric_a = match.group(1).strip()
            fabric_b = match.group(2).strip()
        else:
            words = re.split(r"\bvs\b|\bversus\b|\band\b|\bor\b", query, flags=re.IGNORECASE)
            cleaned = [w.strip().replace("compare", "").strip() for w in words if w.strip()]
            fabric_a = cleaned[0] if len(cleaned) > 0 else "Cotton"
            fabric_b = cleaned[1] if len(cleaned) > 1 else "Polyester"

        result = self.old_agent.compare(fabric_a.strip(), fabric_b.strip(), use_case=query)
        
        return {
            "answer": result["raw_answer"],
            "confidence_score": result["confidence_score"],
            "sources": result.get("sources", []),
            "metadata": result.get("metadata", []),
            "retrieved_chunks": result.get("retrieved_chunks", []),
            "comparison_table": result["comparison_table"],
            "overall_winner": result["overall_winner"],
            "recommendation": result["recommendation"],
            "best_for": result["best_for"],
            "fabric_a": result["fabric_a"],
            "fabric_b": result["fabric_b"],
            "fabric_a_meta": {
                "category": result["fabric_a_data"].get("Category", "") if result["fabric_a_data"] else "",
                "cost": result["fabric_a_data"].get("Cost_Level", "") if result["fabric_a_data"] else "",
                "breathability": result["fabric_a_data"].get("Breathability", "") if result["fabric_a_data"] else "",
                "durability": result["fabric_a_data"].get("Durability", "") if result["fabric_a_data"] else "",
                "sustainability": result["fabric_a_data"].get("Sustainability", "") if result["fabric_a_data"] else "",
            } if result["fabric_a_data"] else {},
            "fabric_b_meta": {
                "category": result["fabric_b_data"].get("Category", "") if result["fabric_b_data"] else "",
                "cost": result["fabric_b_data"].get("Cost_Level", "") if result["fabric_b_data"] else "",
                "breathability": result["fabric_b_data"].get("Breathability", "") if result["fabric_b_data"] else "",
                "durability": result["fabric_b_data"].get("Durability", "") if result["fabric_b_data"] else "",
                "sustainability": result["fabric_b_data"].get("Sustainability", "") if result["fabric_b_data"] else "",
            } if result["fabric_b_data"] else {},
        }
