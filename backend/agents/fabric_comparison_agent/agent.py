import os
import csv
import logging
import re
from typing import Dict, Any, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from agents.base_agent.agent import BaseAgent

logger = logging.getLogger(__name__)

COMPARISON_CSV_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "data", "csv", "fabric_comparison_dataset.csv"
)


def load_comparison_dataset() -> Dict[str, Dict]:
    fabrics: Dict[str, Dict] = {}
    if not os.path.exists(COMPARISON_CSV_PATH):
        logger.warning(f"Comparison dataset not found at {COMPARISON_CSV_PATH}")
        return fabrics
    try:
        with open(COMPARISON_CSV_PATH, newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                name = row.get("Fabric_Name", "").strip()
                if name:
                    fabrics[name.lower()] = {k: v for k, v in row.items()}
    except Exception as e:
        logger.error(f"Error loading comparison dataset: {e}")
    return fabrics


class FabricComparisonAgent(BaseAgent):
    """
    AI agent that compares two fabrics side-by-side across:
    Cost, Weight, Breathability, Shrinkage, Durability, Moisture Management, Sustainability.
    """

    def __init__(self, rag_pipeline):
        super().__init__(
            role="Fabric Comparison Specialist",
            category="fabric",
            rag_pipeline=rag_pipeline
        )
        self.llm = rag_pipeline.llm
        self.dataset = load_comparison_dataset()
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the Fabric Comparison Agent for GarmentIQ.
Your role is to compare fabrics side-by-side across multiple attributes and give a clear winner recommendation.

You have access to this structured fabric data:
{fabric_data}

CRITICAL RULES:
1. All costs/prices MUST be mentioned and compared in Rupees (INR) rather than dollars ($).
2. DO NOT use markdown bolding (double asterisks `**`) anywhere inside the table cells. Keep all attribute names, values, and winners as plain text (e.g. write "Cost (INR)" instead of "**Cost (INR)**").
3. DO NOT label everything as a "Tie". You must carefully evaluate the provided values to choose a clear winner (Fabric A or Fabric B) for each attribute based on the data. For example, for Breathability, Cotton is High and Polyester is Low, so Cotton is the clear Winner, not a Tie.

You MUST produce a structured comparison in EXACTLY this format:

COMPARISON: [Fabric A] vs [Fabric B]

| Attribute           | [Fabric A]         | [Fabric B]         | Winner       |
|---------------------|--------------------|--------------------|--------------|
| Cost (INR)          | ...                | ...                | Fabric A/B   |
| Weight (GSM)        | ...                | ...                | Fabric A/B   |
| Breathability       | ...                | ...                | Fabric A/B   |
| Shrinkage           | ...                | ...                | Fabric A/B   |
| Durability          | ...                | ...                | Fabric A/B   |
| Moisture Management | ...                | ...                | Fabric A/B   |
| Sustainability      | ...                | ...                | Fabric A/B   |
| Stretch             | ...                | ...                | Fabric A/B   |
| Softness            | ...                | ...                | Fabric A/B   |
| Wrinkle Resistance  | ...                | ...                | Fabric A/B   |

OVERALL WINNER: [Fabric Name]

RECOMMENDATION:
* [2-3 sentences explaining when to use Fabric A]
* [2-3 sentences explaining when to use Fabric B]
* [Final advice on which to choose for the user specific use case]

BEST FOR:
[Fabric A]: [comma-separated ideal use cases]
[Fabric B]: [comma-separated ideal use cases]
"""),
            ("human", "{query}")
        ])

    def _lookup_fabric(self, name: str) -> Optional[Dict]:
        name_lower = name.strip().lower()
        if name_lower in self.dataset:
            return self.dataset[name_lower]
        for key, data in self.dataset.items():
            if name_lower in key or key in name_lower:
                return data
        words = set(name_lower.split())
        for key, data in self.dataset.items():
            if words & set(key.split()):
                return data
        return None

    def _format_fabric_data(self, fabric_data: Dict) -> str:
        mapping = {
            "Fabric_Name": "Name",
            "Category": "Category",
            "Typical_Weight_GSM_Range": "Weight GSM",
            "Cost_Level": "Cost Level",
            "Cost_INR_Per_Meter": "Cost INR/meter",
            "Breathability": "Breathability",
            "Breathability_Score": "Breathability Score",
            "Shrinkage_Percent": "Shrinkage Percent",
            "Shrinkage_Level": "Shrinkage Level",
            "Durability": "Durability",
            "Durability_Score": "Durability Score",
            "Moisture_Management": "Moisture Management",
            "Moisture_Regain_Percent": "Moisture Regain Percent",
            "Moisture_Score": "Moisture Score",
            "Sustainability": "Sustainability",
            "Sustainability_Score": "Sustainability Score",
            "Stretch": "Stretch",
            "Softness": "Softness",
            "Wrinkle_Resistance": "Wrinkle Resistance",
            "Heat_Retention": "Heat Retention",
            "Recommended_Use": "Recommended Use",
            "Typical_Seasons": "Best Season",
            "Care_Difficulty": "Care",
            "Pros": "Pros",
            "Cons": "Cons",
        }
        lines = []
        for csv_key, label in mapping.items():
            if csv_key in fabric_data and fabric_data[csv_key]:
                lines.append(f"  {label}: {fabric_data[csv_key]}")
        return "\n".join(lines)

    def compare(self, fabric_a: str, fabric_b: str, use_case: str = "") -> Dict[str, Any]:
        data_a = self._lookup_fabric(fabric_a)
        data_b = self._lookup_fabric(fabric_b)

        fabric_context = ""
        if data_a:
            fabric_context += f"\n=== {fabric_a.title()} Data ===\n{self._format_fabric_data(data_a)}\n"
        else:
            fabric_context += f"\n=== {fabric_a.title()} ===\n  (Use general textile knowledge)\n"
        if data_b:
            fabric_context += f"\n=== {fabric_b.title()} Data ===\n{self._format_fabric_data(data_b)}\n"
        else:
            fabric_context += f"\n=== {fabric_b.title()} ===\n  (Use general textile knowledge)\n"

        rag_query = f"{fabric_a} {fabric_b} fabric comparison properties"
        search_results = self.rag_pipeline.retriever_wrapper.search(
            query=rag_query, filter_dict={"category": "fabric"}
        )
        rag_context = "\n\n".join(res["content"] for res in search_results[:3]) if search_results else ""
        if rag_context:
            fabric_context += f"\n\n=== Additional Knowledge ===\n{rag_context}"

        query_parts = [f"Compare {fabric_a} vs {fabric_b} side by side."]
        if use_case:
            query_parts.append(f"User use case: {use_case}.")
        query_parts.append("Provide a detailed comparison table and recommend which is better.")
        query = " ".join(query_parts)

        chain = self.prompt | self.llm | StrOutputParser()
        raw_answer = chain.invoke({"fabric_data": fabric_context, "query": query})

        comparison_rows = self._parse_comparison_table(raw_answer)
        overall_winner = self._extract_winner(raw_answer)
        recommendation = self._extract_recommendation(raw_answer)
        best_for = self._extract_best_for(raw_answer, fabric_a, fabric_b)
        confidence_score = search_results[0]["similarity_score"] if search_results else 0.5

        return {
            "fabric_a": fabric_a,
            "fabric_b": fabric_b,
            "fabric_a_data": data_a,
            "fabric_b_data": data_b,
            "comparison_table": comparison_rows,
            "overall_winner": overall_winner,
            "recommendation": recommendation,
            "best_for": best_for,
            "raw_answer": raw_answer,
            "confidence_score": float(confidence_score),
            "has_dataset_a": data_a is not None,
            "has_dataset_b": data_b is not None,
        }

    def _parse_comparison_table(self, text: str) -> List[Dict]:
        rows = []
        for line in text.split("\n"):
            line = line.strip()
            if line.startswith("|") and "---" not in line:
                cells = [c.strip() for c in line.split("|") if c.strip()]
                if len(cells) >= 3 and cells[0].lower() not in ["attribute", "comparison", ""]:
                    rows.append({
                        "attribute": cells[0],
                        "fabric_a": cells[1] if len(cells) > 1 else "N/A",
                        "fabric_b": cells[2] if len(cells) > 2 else "N/A",
                        "winner": cells[3] if len(cells) > 3 else "N/A",
                    })
        return rows

    def _extract_winner(self, text: str) -> str:
        for line in text.split("\n"):
            if "OVERALL WINNER:" in line or "Overall Winner:" in line:
                parts = line.split(":", 1)
                if len(parts) > 1:
                    return parts[1].strip().strip("*[]")
        return ""

    def _extract_recommendation(self, text: str) -> List[str]:
        recs = []
        in_rec = False
        for line in text.split("\n"):
            line = line.strip()
            if "RECOMMENDATION:" in line or "Recommendation:" in line:
                in_rec = True
                continue
            if in_rec:
                if "BEST FOR:" in line or "Best For:" in line:
                    break
                if line.startswith("*") or line.startswith("•") or line.startswith("-"):
                    recs.append(line[1:].strip())
        return recs

    def _extract_best_for(self, text: str, fabric_a: str, fabric_b: str) -> Dict[str, str]:
        result = {fabric_a: "", fabric_b: ""}
        in_best = False
        for line in text.split("\n"):
            line = line.strip()
            if "BEST FOR:" in line or "Best For:" in line:
                in_best = True
                continue
            if in_best and line:
                for name in [fabric_a, fabric_b]:
                    if line.lower().startswith(name.lower() + ":"):
                        result[name] = line[len(name)+1:].strip()
        return result

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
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

        result = self.compare(fabric_a.strip(), fabric_b.strip(), use_case=query)
        result["answer"] = f"**[Fabric Comparison Agent]**\n\n{result['raw_answer']}"
        return result
