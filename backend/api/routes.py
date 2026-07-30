import os
import io
import glob
import shutil
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, BackgroundTasks, Form
from pydantic import ValidationError
from PIL import Image as PILImage
import numpy as np

from api.schemas import (
    ChatRequest, ChatResponse,
    SearchRequest, SearchResponse, SearchResult,
    ReindexRequest, GenericResponse
)
from agents.master_agent import MasterAgent
from agents.registry import AgentRegistry

from agents.fabric_recommendation_agent import FabricRecommendationAgent
from agents.fabric_compare_agent import FabricCompareAgent
from agents.defect_detection_agent import DefectDetectionAgent
from agents.cost_estimation_agent import CostEstimationAgent
from agents.fabric_advisor_agent import FabricAdvisorAgent
from agents.knowledge_chat_agent import KnowledgeChatAgent
from agents.nearby_shop_agent import NearbyShopAgent
from agents.manufacturer_intelligence_agent import ManufacturerIntelligenceAgent
from agents.fabric_care_agent import FabricCareAgent

from knowledge.retriever import KnowledgeRetriever
from knowledge.embedding_pipeline import EmbeddingPipeline

logger = logging.getLogger(__name__)
router = APIRouter()

# Use lazy initialization to prevent uvicorn asyncio deadlocks with ML models on Windows
agent_manager = None
retriever = None

def get_agent_manager():
    global agent_manager
    if agent_manager is None:
        logger.info("Initializing True Multi-Agent Orchestrator (MasterAgent)...")
        # Register all available agents
        AgentRegistry.register("fabric_recommendation_agent", FabricRecommendationAgent)
        AgentRegistry.register("fabric_compare_agent", FabricCompareAgent)
        AgentRegistry.register("defect_detection_agent", DefectDetectionAgent)
        AgentRegistry.register("cost_estimation_agent", CostEstimationAgent)
        AgentRegistry.register("fabric_advisor_agent", FabricAdvisorAgent)
        AgentRegistry.register("knowledge_chat_agent", KnowledgeChatAgent)
        AgentRegistry.register("nearby_shop_agent", NearbyShopAgent)
        AgentRegistry.register("manufacturer_intelligence_agent", ManufacturerIntelligenceAgent)
        AgentRegistry.register("fabric_care_agent", FabricCareAgent)
        
        agent_manager = MasterAgent()
    return agent_manager

def get_retriever():
    global retriever
    if retriever is None:
        logger.info("Initializing KnowledgeRetriever...")
        retriever = KnowledgeRetriever()
    return retriever

@router.get("/")
async def root():
    return {"message": "Welcome to GarmentIQ API"}

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/statistics")
async def get_statistics():
    # Placeholder for actual stats querying from Chroma/DB
    return {
        "total_documents": 83000,
        "embedded_chunks": 150000,
    }

@router.get("/sources")
async def get_sources():
    # Placeholder for returning distinct metadata sources
    return {"sources": []}

# ─── Fabric Recommendation Agent Endpoint (AI-powered) ──────────────────────────
fabric_rec_agent = None

def get_fabric_rec_agent():
    global fabric_rec_agent
    if fabric_rec_agent is None:
        logger.info("Initializing FabricRecommendationAgent...")
        from knowledge.rag import GarmentRAG
        from agents.fabric_recommendation_agent.agent import FabricRecommendationAgent
        shared_rag = GarmentRAG(top_k=5)
        fabric_rec_agent = FabricRecommendationAgent(shared_rag)
    return fabric_rec_agent

@router.post("/fabric-agent-query")
async def fabric_agent_query(request: dict):
    """
    AI-powered fabric recommendation using the FabricRecommendationAgent.
    Accepts a natural language query describing garment needs.
    Returns structured Output (fabric name) + Reason (bullet points).
    """
    import asyncio
    query = request.get("query", "").strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query is required")

    # Build enriched query from optional structured params
    garment_type = request.get("garment_type", "")
    season = request.get("season", "")
    comfort = request.get("comfort", "")
    durability = request.get("durability", "")
    stretchability = request.get("stretchability", "")
    moisture_absorption = request.get("moisture_absorption", "")
    budget = request.get("budget", "")

    enriched_query = query
    parts = []
    if garment_type:
        parts.append(f"Garment type: {garment_type}")
    if season:
        parts.append(f"Season: {season}")
    if comfort:
        parts.append(f"Comfort level: {comfort}")
    if durability:
        parts.append(f"Durability: {durability}")
    if stretchability:
        parts.append(f"Stretchability: {stretchability}")
    if moisture_absorption:
        parts.append(f"Moisture absorption: {moisture_absorption}")
    if budget:
        parts.append(f"Budget: {budget}")

    if parts:
        enriched_query = f"{query}\n\nRequirements:\n" + "\n".join(f"- {p}" for p in parts)

    try:
        agent = get_fabric_rec_agent()
        result = await asyncio.to_thread(agent.answer, enriched_query)
        raw_answer = result.get("answer", "")

        # Parse the structured answer: extract Output and Reason sections
        fabric_name = ""
        reasons = []
        lines = raw_answer.split("\n")
        in_reason = False
        for line in lines:
            line = line.strip()
            if line.lower().startswith("output:"):
                fabric_name = line[7:].strip()
            elif line.lower().startswith("reason:"):
                in_reason = True
            elif in_reason and line.startswith("•"):
                reasons.append(line[1:].strip())
            elif in_reason and line.startswith("-"):
                reasons.append(line[1:].strip())
            elif not fabric_name and line and not line.startswith("**"):
                # Try to catch fabric name if it appears after Output: on next line
                pass

        # If parsing failed, return raw answer
        return {
            "fabric_name": fabric_name,
            "reasons": reasons,
            "raw_answer": raw_answer,
            "confidence_score": result.get("confidence_score", 0.0),
            "sources": result.get("sources", []),
            "query": enriched_query
        }

    except Exception as e:
        logger.error(f"Fabric agent query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ─── Manufacturer Intelligence Agent Endpoint ──────────────────────────────────
manufacturer_agent_instance = None

def get_manufacturer_agent():
    global manufacturer_agent_instance
    if manufacturer_agent_instance is None:
        logger.info("Initializing ManufacturerIntelligenceAgent...")
        from agents.manufacturer_intelligence_agent import ManufacturerIntelligenceAgent
        manufacturer_agent_instance = ManufacturerIntelligenceAgent()
    return manufacturer_agent_instance

@router.post("/manufacturer-agent-query")
async def manufacturer_agent_query(request: dict):
    """
    Directly query the Manufacturer Intelligence Agent for a fabric.
    """
    import asyncio
    fabric = request.get("fabric", "").strip()
    if not fabric:
        raise HTTPException(status_code=400, detail="Fabric query is required")

    try:
        agent = get_manufacturer_agent()
        result = await asyncio.to_thread(agent.answer, fabric)
        return result
    except Exception as e:
        logger.error(f"Manufacturer agent query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ─── Fabric Comparison Agent Endpoint ────────────────────────────────────────────
fabric_compare_agent = None

def get_fabric_compare_agent():
    global fabric_compare_agent
    if fabric_compare_agent is None:
        logger.info("Initializing FabricComparisonAgent...")
        from knowledge.rag import GarmentRAG
        from agents.fabric_comparison_agent.agent import FabricComparisonAgent
        shared_rag = GarmentRAG(top_k=5)
        fabric_compare_agent = FabricComparisonAgent(shared_rag)
    return fabric_compare_agent

@router.post("/fabric-compare")
async def fabric_compare(request: dict):
    """
    AI-powered fabric comparison using the FabricComparisonAgent.
    Compares two fabrics side-by-side across Cost, Weight, Breathability,
    Shrinkage, Durability, Moisture Management, Sustainability, Stretch, Softness.
    """
    import asyncio
    fabric_a = request.get("fabric_a", "").strip()
    fabric_b = request.get("fabric_b", "").strip()
    use_case = request.get("use_case", "").strip()

    if not fabric_a or not fabric_b:
        raise HTTPException(status_code=400, detail="Both fabric_a and fabric_b are required")

    try:
        agent = get_fabric_compare_agent()
        result = await asyncio.to_thread(agent.compare, fabric_a, fabric_b, use_case)
        return {
            "fabric_a": result["fabric_a"],
            "fabric_b": result["fabric_b"],
            "comparison_table": result["comparison_table"],
            "overall_winner": result["overall_winner"],
            "recommendation": result["recommendation"],
            "best_for": result["best_for"],
            "raw_answer": result["raw_answer"],
            "confidence_score": result["confidence_score"],
            "has_dataset_a": result["has_dataset_a"],
            "has_dataset_b": result["has_dataset_b"],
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
    except Exception as e:
        logger.error(f"Fabric compare error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ─── Fabric Recommendation Endpoint ────────────────────────────────────────────
import csv as csv_module

FABRIC_CSV_PATH = os.path.join(os.getcwd(), "data", "csv", "fabric_recommendation_dataset.csv")

def load_fabric_dataset():
    fabrics = []
    try:
        with open(FABRIC_CSV_PATH, newline='', encoding='utf-8') as f:
            reader = csv_module.DictReader(f)
            for row in reader:
                fabrics.append(row)
    except Exception as e:
        logger.error(f"Failed to load fabric dataset: {e}")
    return fabrics

@router.post("/recommend-fabrics")
def recommend_fabrics(request: dict):
    """
    Recommend fabrics based on user requirements.
    Accepts: garment_type, season, use_case, stretch, breathability, durability,
             moisture_absorption, comfort, budget, eco_friendly
    """
    try:
        fabrics = load_fabric_dataset()
        if not fabrics:
            raise HTTPException(status_code=500, detail="Fabric dataset not available")

        garment_type = request.get("garment_type", "").lower()
        season = request.get("season", "").lower()
        use_case = request.get("use_case", "").lower()
        stretch_pref = request.get("stretch", "").lower()
        breathability_pref = request.get("breathability", "").lower()
        durability_pref = request.get("durability", "").lower()
        moisture_absorption_pref = request.get("moisture_absorption", "").lower()
        comfort_pref = request.get("comfort", "").lower()
        budget = request.get("budget", "").lower()  # low, medium, high
        eco_friendly = request.get("eco_friendly", False)

        # Map comfort level strings for comparison
        HIGH_LEVELS = ["high", "very high"]
        LOW_LEVELS = ["low"]

        scored = []
        for fabric in fabrics:
            score = 0
            reasons = []

            rec_use = fabric.get("Recommended_Use", "").lower()
            fab_season = fabric.get("Season", "").lower()
            fab_stretch = fabric.get("Stretch", "").lower()
            fab_breath = fabric.get("Breathability", "").lower()
            fab_dur = fabric.get("Durability", "").lower()
            fab_moisture = fabric.get("Moisture_Wicking", "").lower()
            fab_texture = fabric.get("Texture", "").lower()
            fab_price = fabric.get("Price_Range_USD_Per_Meter", "")
            fab_cert = fabric.get("Certifications", "").lower()
            fab_category = fabric.get("Category", "").lower()

            # Garment/use case matching
            if garment_type and garment_type in rec_use:
                score += 4
                reasons.append(f"Ideal for {garment_type}")
            if use_case and use_case in rec_use:
                score += 3
                reasons.append(f"Great for {use_case}")

            # Season matching
            if season and (season in fab_season or "all season" in fab_season):
                score += 3
                reasons.append(f"Suitable for {season}")

            # Stretch / Stretchability preference
            if stretch_pref:
                if stretch_pref in HIGH_LEVELS + ["yes", "stretchy", "very high"] and fab_stretch in HIGH_LEVELS:
                    score += 2
                    reasons.append("High stretchability")
                elif stretch_pref in LOW_LEVELS + ["no", "rigid"] and fab_stretch in LOW_LEVELS:
                    score += 2
                    reasons.append("Non-stretch structure")
                elif stretch_pref == "medium" and fab_stretch == "medium":
                    score += 1
                    reasons.append("Moderate stretch")

            # Breathability preference
            if breathability_pref in HIGH_LEVELS + ["yes", "breathable"] and fab_breath in HIGH_LEVELS:
                score += 2
                reasons.append("Highly breathable")
            elif breathability_pref in LOW_LEVELS and fab_breath in LOW_LEVELS:
                score += 1
            elif breathability_pref == "medium" and fab_breath == "medium":
                score += 1

            # Moisture Absorption preference (maps to Moisture_Wicking column)
            if moisture_absorption_pref:
                if moisture_absorption_pref in HIGH_LEVELS + ["yes", "absorbent"] and fab_moisture in HIGH_LEVELS:
                    score += 3
                    reasons.append("Excellent moisture absorption")
                elif moisture_absorption_pref == "medium" and fab_moisture == "medium":
                    score += 2
                    reasons.append("Good moisture absorption")
                elif moisture_absorption_pref in LOW_LEVELS and fab_moisture in LOW_LEVELS:
                    score += 1
                    reasons.append("Low moisture absorption")

            # Comfort preference (derived from texture softness + breathability + stretch)
            if comfort_pref:
                comfort_score_fabric = 0
                soft_keywords = ["soft", "silky", "smooth", "ultra soft", "extremely soft", "plush"]
                is_soft = any(kw in fab_texture for kw in soft_keywords)
                is_breathable = fab_breath in HIGH_LEVELS
                is_stretchy = fab_stretch in HIGH_LEVELS

                if is_soft:
                    comfort_score_fabric += 1
                if is_breathable:
                    comfort_score_fabric += 1
                if is_stretchy:
                    comfort_score_fabric += 1

                if comfort_pref in HIGH_LEVELS + ["yes"] and comfort_score_fabric >= 2:
                    score += 3
                    reasons.append("Very comfortable to wear")
                elif comfort_pref in HIGH_LEVELS + ["yes"] and comfort_score_fabric == 1:
                    score += 1
                    reasons.append("Moderately comfortable")
                elif comfort_pref == "medium" and comfort_score_fabric >= 1:
                    score += 2
                    reasons.append("Good comfort level")
                elif comfort_pref in LOW_LEVELS and comfort_score_fabric == 0:
                    score += 1

            # Durability preference
            if durability_pref in HIGH_LEVELS + ["yes", "durable"] and fab_dur in HIGH_LEVELS:
                score += 2
                reasons.append("Very durable")
            elif durability_pref == "medium" and fab_dur == "medium":
                score += 1
                reasons.append("Moderate durability")

            # Eco-friendly filter
            if eco_friendly:
                if "gots" in fab_cert or "natural" in fab_category or "semi-synthetic" in fab_category:
                    score += 3
                    reasons.append("Eco-friendly / sustainable")

            # Budget matching
            try:
                price_str = fab_price.replace('"', '').strip()
                parts = price_str.split("-")
                avg_price = (float(parts[0]) + float(parts[-1])) / 2 if len(parts) == 2 else float(parts[0])
                if budget == "low" and avg_price <= 8:
                    score += 2
                    reasons.append("Budget-friendly")
                elif budget == "medium" and 6 <= avg_price <= 20:
                    score += 2
                    reasons.append("Mid-range price")
                elif budget == "high" and avg_price > 20:
                    score += 1
                    reasons.append("Premium quality")
            except Exception:
                pass

            # Ensure at least partial match
            if score > 0:
                scored.append({
                    "fabric_name": fabric.get("Fabric_Name"),
                    "category": fabric.get("Category"),
                    "fiber_composition": fabric.get("Fiber_Composition"),
                    "weight_gsm": fabric.get("Weight_GSM"),
                    "texture": fabric.get("Texture"),
                    "stretch": fabric.get("Stretch"),
                    "breathability": fabric.get("Breathability"),
                    "moisture_wicking": fabric.get("Moisture_Wicking"),
                    "moisture_absorption": fabric.get("Moisture_Wicking"),  # alias for clarity
                    "durability": fabric.get("Durability"),
                    "recommended_use": fabric.get("Recommended_Use"),
                    "season": fabric.get("Season"),
                    "care_instructions": fabric.get("Care_Instructions"),
                    "price_range": fabric.get("Price_Range_INR_Per_Meter"),
                    "certifications": fabric.get("Certifications"),
                    "advantages": fabric.get("Advantages"),
                    "disadvantages": fabric.get("Disadvantages"),
                    "colors": fabric.get("Common_Colors"),
                    "country_of_origin": fabric.get("Country_of_Origin"),
                    "match_score": score,
                    "match_reasons": reasons
                })

        # Sort by score descending, return top 8
        scored.sort(key=lambda x: x["match_score"], reverse=True)
        return {
            "recommendations": scored[:8],
            "total_found": len(scored),
            "query": request
        }

    except Exception as e:
        logger.error(f"Fabric recommendation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/fabric-filters")
async def get_fabric_filters():
    """Return available filter options for the fabric recommendation form."""
    fabrics = load_fabric_dataset()
    garment_types = set()
    seasons = set()
    for f in fabrics:
        for use in f.get("Recommended_Use", "").split(","):
            garment_types.add(use.strip())
        for s in f.get("Season", "").split(" "):
            seasons.add(s.strip())
    return {
        "garment_types": sorted(list(garment_types)),
        "seasons": ["Summer", "Winter", "Spring", "Autumn", "All Season"],
        "stretch_options": ["Any", "Low", "Medium", "High", "Very High"],
        "breathability_options": ["Any", "Low", "Medium", "High", "Very High"],
        "durability_options": ["Any", "Low", "Medium", "High", "Very High"],
        "budget_options": ["Low", "Medium", "High"]
    }

# ─── Cost Estimation Endpoint ──────────────────────────────────────────────────
COST_CSV_PATH = os.path.join(os.getcwd(), "data", "csv", "cost_estimation_dataset.csv")

def load_cost_dataset():
    costs = []
    try:
        # Standard exchange rate 1 USD = 83 INR
        EXCHANGE_RATE = 83.0
        with open(COST_CSV_PATH, newline='', encoding='utf-8') as f:
            reader = csv_module.DictReader(f)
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

@router.get("/cost-factors")
async def get_cost_factors():
    """Returns available fabrication options and default rates from dataset."""
    costs = load_cost_dataset()
    if not costs:
        raise HTTPException(status_code=500, detail="Cost estimation dataset not available")
    
    fabrics = [c for c in costs if c["process"] == "Fabric Cost"]
    dyeing = [c for c in costs if c["process"] == "Dyeing"]
    printing = [c for c in costs if c["process"] == "Printing"]
    stitching = [c for c in costs if c["process"] == "Stitching"]
    packing = [c for c in costs if c["process"] == "Packing"]
    transport = [c for c in costs if c["process"] == "Transportation"]
    
    return {
        "fabrics": fabrics,
        "dyeing": dyeing,
        "printing": printing,
        "stitching": stitching,
        "packing": packing,
        "transportation": transport
    }

@router.post("/estimate-cost")
def estimate_cost(request: dict):
    """
    Calculates estimated garment production cost given options and yield markers.
    Accepts fabric_type, fabric_meters (float), dyeing_type, printing_type, stitching_type, packing_type, transportation_type.
    """
    try:
        costs = load_cost_dataset()
        if not costs:
            raise HTTPException(status_code=500, detail="Cost estimation dataset not available")

        # Extract values
        fabric_type = request.get("fabric_type", "Cotton Jersey")
        fabric_meters = float(request.get("fabric_meters", 1.5))
        dyeing_type = request.get("dyeing_type", "Reactive Dyeing (Natural)")
        printing_type = request.get("printing_type", "No Printing")
        stitching_type = request.get("stitching_type", "Basic (T-shirts/Underwear)")
        packing_type = request.get("packing_type", "Basic Polybag")
        transportation_type = request.get("transportation_type", "Local (Tirupur domestic)")
        quantity = int(request.get("quantity", 1000))

        # Lookups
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
                # Fabric weight calculation for dyeing (approx 0.3kg fabric per meter on average)
                fabric_weight_kg = fabric_meters * 0.3
                dyeing_cost_val = c_val * fabric_weight_kg
            elif proc == "Printing" and ftype == printing_type:
                # If printing is rotary per meter, multiply, else flat rate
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

        subtotal_garment = (
            fabric_cost_val +
            dyeing_cost_val +
            printing_cost_val +
            stitching_cost_val +
            packing_cost_val +
            transportation_cost_val
        )

        total_batch_cost = subtotal_garment * quantity

        # Basic margin suggestions
        wholesale_price = subtotal_garment * 1.35
        retail_price = subtotal_garment * 2.2

        return {
            "breakdown": {
                "fabric": {
                    "name": fabric_type,
                    "unit_cost": (fabric_cost_val / fabric_meters) if fabric_meters > 0 else 0,
                    "quantity": fabric_meters,
                    "total": round(fabric_cost_val, 2)
                },
                "dyeing": {
                    "name": dyeing_type,
                    "total": round(dyeing_cost_val, 2)
                },
                "printing": {
                    "name": printing_type,
                    "total": round(printing_cost_val, 2)
                },
                "stitching": {
                    "name": stitching_type,
                    "total": round(stitching_cost_val, 2)
                },
                "packing": {
                    "name": packing_type,
                    "total": round(packing_cost_val, 2)
                },
                "transportation": {
                    "name": transportation_type,
                    "total": round(transportation_cost_val, 2)
                }
            },
            "unit_cost": round(subtotal_garment, 2),
            "batch_quantity": quantity,
            "batch_total": round(total_batch_cost, 2),
            "suggested_pricing": {
                "wholesale": round(wholesale_price, 2),
                "retail": round(retail_price, 2)
            },
            "currency": "INR",
            "currency_symbol": "₹"
        }
    except Exception as e:
        logger.error(f"Cost estimation calculation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))



@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    manager = get_agent_manager()
    if not manager:
        raise HTTPException(status_code=500, detail="Agent Manager failed to initialize")
    try:
        result = await manager.process(
            query=request.query, 
            session_id=request.session_id
        )
        return ChatResponse(**result)

    except Exception as e:
        logger.error(f"Error during chat: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/search", response_model=SearchResponse)
async def search(request: SearchRequest):
    ret = get_retriever()
    if not ret:
        raise HTTPException(status_code=500, detail="Retriever failed to initialize")
    try:
        results = ret.search(request.query, top_k=request.top_k, filter_dict=request.filter_dict)
        search_results = [SearchResult(**res) for res in results]
        return SearchResponse(results=search_results)
    except Exception as e:
        logger.error(f"Error during search: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/upload", response_model=GenericResponse)
async def upload_file(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    # Create necessary dirs
    base_dir = os.path.join(os.getcwd(), "data")
    file_ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    
    # Map to appropriate folder based on requirement
    folder_map = {
        "pdf": "pdf", "csv": "csv", "xlsx": "excel", "xls": "excel",
        "docx": "manuals", "txt": "manuals", "json": "json"
    }
    
    target_folder = folder_map.get(file_ext, "manuals")
    target_dir = os.path.join(base_dir, target_folder)
    os.makedirs(target_dir, exist_ok=True)
    
    file_path = os.path.join(target_dir, file.filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Step 7 Upload Pipeline integration
        def trigger_indexing():
            try:
                logger.info(f"Triggering background index for uploaded file: {file.filename}")
                pipeline = EmbeddingPipeline()
                pipeline.build()
            except Exception as e:
                logger.error(f"Background indexing failed: {e}")

        # Trigger automatic indexing without rebuilding the complete DB (Incremental)
        background_tasks.add_task(trigger_indexing)
        
        return GenericResponse(message=f"File {file.filename} uploaded successfully and background indexing started.")
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")

@router.post("/reindex", response_model=GenericResponse)
async def reindex(request: ReindexRequest, background_tasks: BackgroundTasks):
    def run_reindex():
        try:
            logger.info("Starting manual reindex process...")
            pipeline = EmbeddingPipeline()
            pipeline.build(batch_size=request.batch_size)
            logger.info("Manual reindex completed.")
        except Exception as e:
            logger.error(f"Manual reindex failed: {e}")
            
    background_tasks.add_task(run_reindex)
    return GenericResponse(message="Reindexing started in background.")

@router.post("/detect-defects")
async def detect_defects(
    filename: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None)
):
    try:
        # 1. Check if filename was provided (for dataset images)
        if filename:
            # Clean up filename from paths
            basename = os.path.basename(filename)
            # Find in TFD dataset directory
            # TFD filenames are like 001-003.png
            # We check if there's a corresponding .txt file
            name_no_ext, _ = os.path.splitext(basename)
            parts = name_no_ext.split("-")
            if len(parts) == 2:
                folder = parts[0]
                txt_path = os.path.join("data", "extracted", "TFD Textile Dataset", folder, f"{name_no_ext}.txt")
                if os.path.exists(txt_path):
                    parsed = parse_annotation_file(txt_path)
                    if parsed:
                        return parsed

            # Fallback search if filename pattern didn't match directly
            search_pattern = os.path.join("data", "extracted", "TFD Textile Dataset", "**", f"{name_no_ext}.txt")
            txt_files = glob.glob(search_pattern, recursive=True)
            if txt_files:
                parsed = parse_annotation_file(txt_files[0])
                if parsed:
                    return parsed

        # 2. Check if a custom file upload was provided
        if file:
            content = await file.read()
            return detect_custom_image_defects(content, file.filename)

        raise HTTPException(status_code=400, detail="Either filename or file upload must be provided.")
    except Exception as e:
        logger.error(f"Defect detection failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def parse_annotation_file(file_path: str):
    try:
        with open(file_path, "r") as f:
            lines = [line.strip() for line in f.readlines() if line.strip()]
        if len(lines) < 5:
            return None
        width = int(lines[0])
        height = int(lines[1])
        grid_w = int(lines[2])
        grid_h = int(lines[3])
        has_defect = int(lines[4]) == 1
        
        grid = []
        for line in lines[5:]:
            row = [int(x) for x in line.split()]
            if row:
                grid.append(row)
        
        # Calculate defect percentage
        total_blocks = grid_w * grid_h
        defect_blocks = sum(sum(row) for row in grid)
        defect_percentage = (defect_blocks / total_blocks) * 100

        return {
            "filename": os.path.basename(file_path).replace(".txt", ".png"),
            "width": width,
            "height": height,
            "grid_w": grid_w,
            "grid_h": grid_h,
            "has_defect": has_defect,
            "defect_percentage": round(defect_percentage, 2),
            "grid": grid
        }
    except Exception as e:
        logger.error(f"Error parsing annotation file {file_path}: {e}")
        return None

def detect_custom_image_defects(image_bytes: bytes, filename: str):
    try:
        # Load as RGB to check for color anomalies (markers)
        img_rgb = PILImage.open(io.BytesIO(image_bytes)).convert("RGB")
        img_rgb = img_rgb.resize((256, 256))
        arr_rgb = np.array(img_rgb)
        
        # Grayscale representation
        img_gray = img_rgb.convert("L")
        arr_gray = np.array(img_gray)
        
        grid = []
        has_defect = False
        block_size = 16
        
        # Calculate global statistics
        median_gray = np.median(arr_gray)
        std_gray = np.std(arr_gray)
        
        # Saturation channel: max(R,G,B) - min(R,G,B)
        arr_sat = np.max(arr_rgb, axis=2).astype(float) - np.min(arr_rgb, axis=2).astype(float)

        for r in range(16):
            row = []
            for c in range(16):
                block_gray = arr_gray[r*block_size:(r+1)*block_size, c*block_size:(c+1)*block_size]
                block_mean = np.mean(block_gray)
                block_min = np.min(block_gray)
                block_std = np.std(block_gray)
                
                block_sat = arr_sat[r*block_size:(r+1)*block_size, c*block_size:(c+1)*block_size]
                block_max_sat = np.max(block_sat)
                
                is_anomaly = False
                
                # Heuristic 1: Contains very dark pixels (e.g., black spots/holes)
                if block_min < median_gray - 2.2 * std_gray or block_min < 55:
                    is_anomaly = True
                
                # Heuristic 2: Contains highly saturated color (red/colored pen markup)
                if block_max_sat > 35:
                    is_anomaly = True
                    
                # Heuristic 3: High standard deviation (tear/cut/edge)
                if block_std > 2.0 * std_gray:
                    is_anomaly = True

                # Heuristic 4: Block mean deviates significantly from global median
                if abs(block_mean - median_gray) > 1.8 * std_gray:
                    is_anomaly = True
                
                if is_anomaly:
                    has_defect = True
                row.append(1 if is_anomaly else 0)
            grid.append(row)
            
        total_blocks = 256
        defect_blocks = sum(sum(row) for row in grid)
        defect_percentage = (defect_blocks / total_blocks) * 100

        return {
            "filename": filename,
            "width": 256,
            "height": 256,
            "grid_w": 16,
            "grid_h": 16,
            "has_defect": has_defect,
            "defect_percentage": round(defect_percentage, 2),
            "grid": grid
        }
    except Exception as e:
        logger.error(f"Custom image analysis failed: {e}")
        return {
            "filename": filename,
            "width": 256,
            "height": 256,
            "grid_w": 16,
            "grid_h": 16,
            "has_defect": False,
            "defect_percentage": 0.0,
            "grid": [[0]*16 for _ in range(16)]
        }


# ─── Nearby Textile Shop Recommendation Agent Endpoint ───────────────────────
nearby_shop_agent_instance = None

def get_nearby_shop_agent():
    global nearby_shop_agent_instance
    if nearby_shop_agent_instance is None:
        logger.info("Initializing NearbyShopAgent...")
        from agents.nearby_shop_agent.agent import NearbyShopAgent
        nearby_shop_agent_instance = NearbyShopAgent()
    return nearby_shop_agent_instance

@router.post("/nearby-shops")
async def find_nearby_shops(request: dict):
    """
    Find nearby textile/fabric shops based on the user's GPS location.
    Queries OpenStreetMap Overpass API for live data, falls back to Tirupur dataset.

    Request body:
        lat (float): User latitude
        lon (float): User longitude
        radius_km (float, optional): Search radius in km (default: 5.0)
        query (str, optional): Search string containing location and/or fabric requirements
        limit (int, optional): Max results (default: 20)
    """
    import asyncio
    lat = request.get("lat")
    lon = request.get("lon")

    if lat is None or lon is None:
        raise HTTPException(status_code=400, detail="lat and lon are required")

    try:
        lat = float(lat)
        lon = float(lon)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="lat and lon must be numeric")

    radius_km = float(request.get("radius_km", 5.0))
    query = str(request.get("query", "")).strip()
    limit = int(request.get("limit", 20))

    try:
        agent = get_nearby_shop_agent()
        result = await asyncio.to_thread(
            agent.find_shops,
            lat=lat,
            lon=lon,
            radius_km=radius_km,
            query=query,
            limit=limit
        )
        return result
    except Exception as e:
        logger.error(f"Nearby shop search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
