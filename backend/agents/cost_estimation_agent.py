import logging
import json
from typing import Dict, Any, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from agents.base_agent.agent import BaseAgent
import csv
import os

logger = logging.getLogger(__name__)

COST_CSV_PATH = os.path.join(os.getcwd(), "data", "csv", "cost_estimation_dataset.csv")

def load_cost_dataset():
    costs = []
    try:
        with open(COST_CSV_PATH, newline='', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                cost_val = float(row["Cost_Per_Unit"])
                costs.append({
                    "process": row["Process"],
                    "fabric_type": row["Fabric_Type"],
                    "cost_per_unit": round(cost_val, 2),
                    "unit": row["Unit"],
                    "currency": row["Currency"],
                    "details": row["Details"]
                })
    except Exception as e:
        logger.error(f"Failed to load cost dataset: {e}")
    return costs

class CostEstimationAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Cost Estimator",
            category="cost",
            rag_pipeline=rag_pipeline
        )
        self.extraction_prompt = ChatPromptTemplate.from_messages([
            ("system", """You are a cost parameter extraction assistant for GarmentIQ.
Analyze the user's request and extract the parameters needed for manufacturing cost estimation.

Available Fabrics:
- Cotton Jersey
- Linen Plain
- Polyester Interlock
- Silk Satin
- Wool Flannel
- Denim Twill

Available Dyeing:
- Reactive Dyeing (Natural)
- Acid Dyeing (Synthetic)
- Pigment Dyeing (Basic)
- No Dyeing

Available Printing:
- Rotary Screen Printing
- Digital Pigment Printing
- No Printing

Available Stitching:
- Basic (T-shirts/Underwear)
- Medium (Shirts/Dresses)
- Complex (Jackets/Suits)

Available Packing:
- Basic Polybag
- Premium Gift Box
- Eco-friendly Carton

Available Transportation:
- Local (Tirupur domestic)
- Air Freight (International)
- Ocean Freight (International)

Return the parameters as JSON matching this schema:
{{
    "fabric_type": "string (one of the available fabrics, default 'Cotton Jersey')",
    "fabric_meters": "float (average meters per garment, default 1.5)",
    "dyeing_type": "string (one of the available dyeing methods, default 'Reactive Dyeing (Natural)')",
    "printing_type": "string (one of the available printing methods, default 'No Printing')",
    "stitching_type": "string (one of the available stitching methods, default 'Basic (T-shirts/Underwear)')",
    "packing_type": "string (one of the available packing methods, default 'Basic Polybag')",
    "transportation_type": "string (one of the available transportation types, default 'Local (Tirupur domestic)')",
    "quantity": "int (number of garments to produce, default 1000)"
}}
"""),
            ("human", "{query}")
        ])

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info(f"[CostEstimationAgent] Estimating costs for query: {query}")
        
        # Extract parameters using LLM
        chain = self.extraction_prompt | self.llm | JsonOutputParser()
        try:
            params = chain.invoke({"query": query})
        except Exception as e:
            logger.warning(f"Failed to extract cost parameters via LLM: {e}")
            params = {
                "fabric_type": "Cotton Jersey",
                "fabric_meters": 1.5,
                "dyeing_type": "Reactive Dyeing (Natural)",
                "printing_type": "No Printing",
                "stitching_type": "Basic (T-shirts/Underwear)",
                "packing_type": "Basic Polybag",
                "transportation_type": "Local (Tirupur domestic)",
                "quantity": 1000
            }

        # Run cost calculation using the exact logic from routes.py
        costs = load_cost_dataset()
        fabric_type = params.get("fabric_type", "Cotton Jersey")
        fabric_meters = float(params.get("fabric_meters", 1.5))
        dyeing_type = params.get("dyeing_type", "Reactive Dyeing (Natural)")
        printing_type = params.get("printing_type", "No Printing")
        stitching_type = params.get("stitching_type", "Basic (T-shirts/Underwear)")
        packing_type = params.get("packing_type", "Basic Polybag")
        transportation_type = params.get("transportation_type", "Local (Tirupur domestic)")
        quantity = int(params.get("quantity", 1000))

        fabric_cost_val = 0.0
        dyeing_cost_val = 0.0
        printing_cost_val = 0.0
        stitching_cost_val = 0.0
        packing_cost_val = 0.0
        transportation_cost_val = 0.0

        for c in costs:
            proc = c["process"]
            ftype = c["fabric_type"]
            c_val = c["cost_per_unit"]

            if proc == "Fabric Cost" and ftype == fabric_type:
                fabric_cost_val = c_val * fabric_meters
            elif proc == "Dyeing" and ftype == dyeing_type:
                fabric_weight_kg = fabric_meters * 0.3
                dyeing_cost_val = c_val * fabric_weight_kg
            elif proc == "Printing" and ftype == printing_type:
                if c["unit"] == "Meter":
                    printing_cost_val = c_val * fabric_meters
                else:
                    printing_cost_val = c_val
            elif proc == "Stitching" and ftype == stitching_type:
                stitching_cost_val = c_val
            elif proc == "Packing" and ftype == packing_type:
                packing_cost_val = c_val
            elif proc == "Transportation" and ftype == transportation_type:
                transportation_cost_val = c_val

        # Add generic accessories & packaging estimate
        accessories_cost_val = 25.0 # flat Accessories cost in INR per unit

        unit_cost = (
            fabric_cost_val +
            dyeing_cost_val +
            printing_cost_val +
            stitching_cost_val +
            packing_cost_val +
            transportation_cost_val +
            accessories_cost_val
        )
        total_cost = unit_cost * quantity

        # Structure response
        answer = f"""### Cost Estimation Breakdown for {quantity:,} units of {fabric_type} garments:

- **Fabric Cost**: ₹{fabric_cost_val * quantity:,.2f} (₹{fabric_cost_val:.2f} per unit)
- **Stitching Cost**: ₹{stitching_cost_val * quantity:,.2f} (₹{stitching_cost_val:.2f} per unit)
- **Dyeing Cost**: ₹{dyeing_cost_val * quantity:,.2f} (₹{dyeing_cost_val:.2f} per unit)
- **Printing Cost**: ₹{printing_cost_val * quantity:,.2f} (₹{printing_cost_val:.2f} per unit)
- **Accessories**: ₹{accessories_cost_val * quantity:,.2f} (₹{accessories_cost_val:.2f} per unit)
- **Packaging Cost**: ₹{packing_cost_val * quantity:,.2f} (₹{packing_cost_val:.2f} per unit)
- **Transportation Cost**: ₹{transportation_cost_val * quantity:,.2f} (₹{transportation_cost_val:.2f} per unit)

---
**Total Estimated Unit Cost**: ₹{unit_cost:,.2f}
**Total Estimated Batch Cost**: ₹{total_cost:,.2f}
"""

        return {
            "answer": answer,
            "confidence_score": 0.98,
            "sources": [],
            "metadata": [],
            "retrieved_chunks": [],
            "cost_breakdown": {
                "unit_cost": unit_cost,
                "batch_total": total_cost,
                "quantity": quantity
            }
        }
