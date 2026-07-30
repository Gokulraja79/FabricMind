from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class ChatRequest(BaseModel):
    query: str
    session_id: Optional[str] = None
    filter_dict: Optional[Dict[str, Any]] = None
    orchestration_mode: Optional[str] = "orchestrator"


class ChatResponse(BaseModel):
    answer: str
    confidence_score: float
    sources: List[str]
    metadata: List[Dict[str, Any]]
    retrieved_chunks: List[str]
    agents_invoked: Optional[List[str]] = None
    individual_responses: Optional[Dict[str, str]] = None
    processing_time: Optional[float] = None
    comparison_table: Optional[List[Dict[str, Any]]] = None
    overall_winner: Optional[str] = None
    recommendation: Optional[List[str]] = None
    best_for: Optional[Dict[str, str]] = None
    fabric_a: Optional[str] = None
    fabric_b: Optional[str] = None
    fabric_a_meta: Optional[Dict[str, Any]] = None
    fabric_b_meta: Optional[Dict[str, Any]] = None
    defect_info: Optional[Dict[str, Any]] = None
    cost_breakdown: Optional[Dict[str, Any]] = None




class SearchRequest(BaseModel):
    query: str
    top_k: int = 5
    filter_dict: Optional[Dict[str, Any]] = None

class SearchResult(BaseModel):
    content: str
    similarity_score: float
    metadata: Dict[str, Any]

class SearchResponse(BaseModel):
    results: List[SearchResult]

class ReindexRequest(BaseModel):
    batch_size: int = 100
    
class GenericResponse(BaseModel):
    message: str
