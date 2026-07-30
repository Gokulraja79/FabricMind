import logging
from fastapi import APIRouter, HTTPException
from typing import Dict, Any

from services.fabric_care_service import FabricCareService

logger = logging.getLogger(__name__)
router = APIRouter()

fabric_care_service_instance = None

def get_fabric_care_service():
    global fabric_care_service_instance
    if fabric_care_service_instance is None:
        logger.info("Initializing FabricCareService...")
        fabric_care_service_instance = FabricCareService()
    return fabric_care_service_instance

@router.post("/fabric-care")
async def fabric_care_query(request: dict) -> Dict[str, Any]:
    """
    Get comprehensive care instructions for a specific fabric.
    """
    import asyncio
    fabric = request.get("fabric", "").strip()
    if not fabric:
        raise HTTPException(status_code=400, detail="Fabric name is required")
        
    try:
        service = get_fabric_care_service()
        # Use asyncio.to_thread to prevent event loop blocking on LangChain sync calls
        result = await asyncio.to_thread(service.get_care_guide, fabric)
        return result
    except Exception as e:
        logger.error(f"Fabric Care API error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
