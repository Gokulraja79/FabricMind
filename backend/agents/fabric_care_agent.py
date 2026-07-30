import logging
import json
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser

from knowledge.llm import get_llm
from knowledge.rag import GarmentRAG
from services.fabric_property_analyzer import FabricPropertyAnalyzer

logger = logging.getLogger(__name__)

class CareGuideResponse(BaseModel):
    fabric_name: str = Field(description="The name of the fabric")
    maintenance_level: str = Field(description="Easy, Moderate, or High")
    care_score: int = Field(description="Score from 0 to 100")
    care_score_explanation: str = Field(description="Why this score was given")
    washing: Dict[str, str] = Field(description="Washing instructions, including method, temp, detergent, bleach")
    drying: Dict[str, str] = Field(description="Drying instructions, including method and heat level")
    ironing: Dict[str, str] = Field(description="Ironing instructions, including heat and steam")
    storage: Dict[str, str] = Field(description="Storage instructions, e.g. Fold or Hang, environment")
    shrinkage_risk: str = Field(description="Low, Medium, or High")
    wrinkle_level: str = Field(description="Low, Medium, or High")
    special_tips: List[str] = Field(description="Specific actionable tips for care")
    expected_lifespan: str = Field(description="Expected lifespan in years with proper care")
    professional_care_recommended: bool = Field(description="True if dry cleaning or professional care is highly recommended")

class FabricCareAgent:
    def __init__(self):
        self.llm = get_llm()
        self.rag = GarmentRAG(top_k=3)
        self.analyzer = FabricPropertyAnalyzer()
        
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the GarmentIQ Fabric Care & Maintenance Agent.
Your job is to provide a highly detailed, professional, and structured care guide for any given fabric.

Fabric: {fabric_name}
Analyzed Properties: {properties}
Knowledge Base Context: {context}

Using the above information and your expert textile knowledge, generate a comprehensive Fabric Care Guide.

Ensure the output is strictly valid JSON matching the schema below.
OUTPUT SCHEMA:
{{
    "fabric_name": "string",
    "maintenance_level": "string", // "Easy", "Moderate", "High"
    "care_score": 0, // integer 0-100
    "care_score_explanation": "string",
    "washing": {{
        "method": "string",
        "temperature": "string",
        "detergent": "string",
        "bleach": "string"
    }},
    "drying": {{
        "method": "string",
        "heat": "string"
    }},
    "ironing": {{
        "heat": "string",
        "steam": "string"
    }},
    "storage": {{
        "method": "string",
        "environment": "string"
    }},
    "shrinkage_risk": "string", // "Low", "Medium", "High"
    "wrinkle_level": "string", // "Low", "Medium", "High"
    "special_tips": ["string", "string"],
    "expected_lifespan": "string",
    "professional_care_recommended": false
}}
"""),
            ("human", "Generate the care guide for {fabric_name}.")
        ])

    def generate_care_guide(self, fabric_name: str) -> dict:
        try:
            properties = self.analyzer.analyze(fabric_name)
            
            # Retrieve from knowledge base
            context_results = self.rag.search(f"{fabric_name} care instructions washing drying maintenance")
            context = "\n".join([c["content"] for c in context_results])
            
            chain = self.prompt | self.llm | JsonOutputParser(pydantic_object=CareGuideResponse)
            
            result = chain.invoke({
                "fabric_name": fabric_name,
                "properties": json.dumps(properties),
                "context": context if context else "No additional context found in KB."
            })
            
            # Add sources
            result["sources"] = list(set([c["source"] for c in context_results]))
            return result
        except Exception as e:
            logger.error(f"Fabric Care Agent error: {e}")
            raise e
