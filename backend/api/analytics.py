from fastapi import APIRouter
from typing import Dict, Any

router = APIRouter()

@router.get("/knowledge-statistics")
async def get_knowledge_stats() -> Dict[str, Any]:
    # In a real app, this would query ChromaDB or PostgreSQL for actual stats
    return {
        "total_documents": 83000,
        "embedded_chunks": 150000,
        "total_categories": 12,
        "storage_used_mb": 450
    }

@router.get("/category-distribution")
async def get_category_distribution() -> Dict[str, Any]:
    return {
        "distribution": [
            {"category": "Books", "count": 12000},
            {"category": "Manuals", "count": 20000},
            {"category": "Standards", "count": 5000},
            {"category": "Reports", "count": 15000},
            {"category": "Suppliers", "count": 31000}
        ]
    }

@router.get("/embedding-statistics")
async def get_embedding_stats() -> Dict[str, Any]:
    return {
        "last_index_run": "2023-10-25T10:00:00Z",
        "chunks_indexed_last_run": 500,
        "total_embedding_time_minutes": 120
    }

@router.get("/upload-statistics")
async def get_upload_stats() -> Dict[str, Any]:
    return {
        "total_uploads_this_week": 45,
        "most_common_type": "PDF"
    }

@router.get("/search-analytics")
async def get_search_analytics() -> Dict[str, Any]:
    return {
        "total_searches_this_month": 12500,
        "average_latency_ms": 120
    }

@router.get("/popular-questions")
async def get_popular_questions() -> Dict[str, Any]:
    return {
        "questions": [
            "What is the required GSM for winter jackets?",
            "List the top organic cotton suppliers.",
            "What are the OEKO-TEX certification requirements?",
            "Explain the difference between weaving and knitting defects."
        ]
    }

@router.get("/recent-activity")
async def get_recent_activity() -> Dict[str, Any]:
    return {
        "activities": [
            {"action": "upload", "details": "Uploaded 'Q3_Inspection_Report.pdf'", "time": "10 mins ago"},
            {"action": "chat", "details": "Asked about fabric weaving defects", "time": "25 mins ago"},
            {"action": "reindex", "details": "Completed full database reindex", "time": "2 hours ago"}
        ]
    }
