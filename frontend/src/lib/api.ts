const API_BASE_URL = "http://localhost:8000/api/v1";

export async function fabricAgentQuery(params: {
  query: string;
  garment_type?: string;
  season?: string;
  comfort?: string;
  durability?: string;
  stretchability?: string;
  moisture_absorption?: string;
  budget?: string;
}): Promise<{
  fabric_name: string;
  reasons: string[];
  raw_answer: string;
  confidence_score: number;
  sources: string[];
  query: string;
}> {
  const response = await fetch(`${API_BASE_URL}/fabric-agent-query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to query fabric agent");
  }
  return response.json();
}

export async function fabricCompare(params: {
  fabric_a: string;
  fabric_b: string;
  use_case?: string;
}): Promise<{
  fabric_a: string;
  fabric_b: string;
  comparison_table: Array<{ attribute: string; fabric_a: string; fabric_b: string; winner: string }>;
  overall_winner: string;
  recommendation: string[];
  best_for: Record<string, string>;
  raw_answer: string;
  confidence_score: number;
  has_dataset_a: boolean;
  has_dataset_b: boolean;
  fabric_a_meta: Record<string, string>;
  fabric_b_meta: Record<string, string>;
}> {
  const response = await fetch(`${API_BASE_URL}/fabric-compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as Record<string, string>).detail || "Failed to compare fabrics");
  }
  return response.json();
}

export async function manufacturerAgentQuery(params: {
  fabric: string;
}) {
  const response = await fetch(`${API_BASE_URL}/manufacturer-agent-query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to query manufacturer agent");
  }
  return response.json();
}


export async function fetchKnowledgeStats() {
  const response = await fetch(`${API_BASE_URL}/analytics/knowledge-statistics`);
  if (!response.ok) throw new Error("Failed to fetch knowledge stats");
  return response.json();
}

export async function fetchCategoryDistribution() {
  const response = await fetch(`${API_BASE_URL}/analytics/category-distribution`);
  if (!response.ok) throw new Error("Failed to fetch category distribution");
  return response.json();
}

export async function fetchRecentActivity() {
  const response = await fetch(`${API_BASE_URL}/analytics/recent-activity`);
  if (!response.ok) throw new Error("Failed to fetch recent activity");
  return response.json();
}

export async function sendChatMessage(query: string, sessionId?: string) {
  const orchestrationMode = localStorage.getItem("setting_orchestration") || "orchestrator";
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ 
      query, 
      session_id: sessionId,
      orchestration_mode: orchestrationMode
    }),
  });

  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to send chat message");
  }
  
  return response.json();
}

export async function detectDefects(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  
  const response = await fetch(`${API_BASE_URL}/detect-defects`, {
    method: "POST",
    body: formData,
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to run defect detection");
  }
  return response.json();
}

export async function detectDefectsByFilename(filename: string) {
  const formData = new FormData();
  formData.append("filename", filename);
  
  const response = await fetch(`${API_BASE_URL}/detect-defects`, {
    method: "POST",
    body: formData,
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to run defect detection on dataset image");
  }
  return response.json();
}

export async function recommendFabrics(params: {
  garment_type?: string;
  season?: string;
  use_case?: string;
  stretch?: string;
  breathability?: string;
  durability?: string;
  moisture_absorption?: string;
  comfort?: string;
  budget?: string;
  eco_friendly?: boolean;
}) {
  const response = await fetch(`${API_BASE_URL}/recommend-fabrics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to get fabric recommendations");
  }
  return response.json();
}

export async function getFabricFilters() {
  const response = await fetch(`${API_BASE_URL}/fabric-filters`);
  if (!response.ok) throw new Error("Failed to fetch fabric filters");
  return response.json();
}

export async function fetchCostFactors() {
  const response = await fetch(`${API_BASE_URL}/cost-factors`);
  if (!response.ok) throw new Error("Failed to fetch cost factors");
  return response.json();
}

export async function calculateCostEstimate(params: {
  fabric_type: string;
  fabric_meters: number;
  dyeing_type: string;
  printing_type: string;
  stitching_type: string;
  packing_type: string;
  transportation_type: string;
  quantity: number;
}) {
  const response = await fetch(`${API_BASE_URL}/estimate-cost`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params)
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to calculate cost estimate");
  }
  return response.json();
}

export async function fetchNearbyShops(params: {
  lat: number;
  lon: number;
  radius_km?: number;
  query?: string;
  limit?: number;
}): Promise<{
  shops: Array<{
    name: string;
    address: string;
    lat: number;
    lon: number;
    distance_km: number;
    rating: number;
    fabric_types: string[];
    phone: string;
    opening_hours: string;
    website: string;
    is_recommended: boolean;
    source: string;
  }>;
  total_found: number;
  summary: string;
  data_source: string;
  search_lat: number;
  search_lon: number;
  radius_km: number;
}> {
  const response = await fetch(`${API_BASE_URL}/nearby-shops`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as Record<string, string>).detail || "Failed to fetch nearby shops");
  }
  return response.json();
}

export async function getFabricCareGuide(fabricName: string) {
  const response = await fetch(`${API_BASE_URL}/fabric-care`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fabric: fabricName }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to get fabric care guide");
  }
  return response.json();
}
