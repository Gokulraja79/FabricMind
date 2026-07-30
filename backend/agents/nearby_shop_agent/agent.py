import os
import json
import logging
import math
import urllib.request
import urllib.parse
from typing import List, Dict, Any

from knowledge.llm import get_llm

logger = logging.getLogger(__name__)

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in km between two GPS coordinates."""
    R = 6371.0  # Earth's radius in km
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def get_google_maps_key() -> str:
    key = os.getenv("GOOGLE_MAPS_API_KEY")
    if not key:
        # Fallback: dynamically read from .env file so the user doesn't have to restart the server
        try:
            env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
            with open(env_path, "r") as f:
                for line in f:
                    if line.startswith("GOOGLE_MAPS_API_KEY="):
                        key = line.split("=", 1)[1].strip()
                        os.environ["GOOGLE_MAPS_API_KEY"] = key
                        break
        except Exception as e:
            logger.warning(f"Failed to read .env manually: {e}")
            
    if not key:
        raise ValueError("Google Maps API Key is missing. Please add GOOGLE_MAPS_API_KEY to the backend .env file.")
    return key


def query_google_places(lat: float, lon: float, radius_km: float, query: str) -> List[Dict]:
    """
    Query Google Maps Places API (New) for shops.
    """
    key = get_google_maps_key()
    radius_m = int(radius_km * 1000)
    
    url = "https://places.googleapis.com/v1/places:searchText"
    headers = {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location,places.rating,places.types,places.id",
        "Content-Type": "application/json"
    }
    
    text_query = query if query.strip() else "textile shops"
    
    body = {
        "textQuery": text_query,
        "locationBias": {
            "circle": {
                "center": {"latitude": lat, "longitude": lon},
                "radius": radius_m
            }
        }
    }

    try:
        req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("places", [])
    except urllib.error.HTTPError as e:
        logger.error(f"[NearbyShopAgent] Google Places API HTTP Error: {e.read().decode()}")
        return []
    except Exception as e:
        logger.error(f"[NearbyShopAgent] Failed to query Google Places API: {e}")
        return []


def parse_google_places(results: List[Dict], user_lat: float, user_lon: float) -> List[Dict]:
    """Convert raw Google Places (New) results into standardized shop dicts."""
    shops = []
    for r in results:
        name = r.get("displayName", {}).get("text", "Textile Shop")
        lat = r.get("location", {}).get("latitude")
        lon = r.get("location", {}).get("longitude")
        
        if not lat or not lon:
            continue

        distance_km = haversine_distance(user_lat, user_lon, lat, lon)
        address = r.get("formattedAddress", "Address unavailable")
        
        # Derive fabric types loosely from name and types
        fabric_types = []
        types_str = " ".join(r.get("types", [])).lower()
        if "fabric" in types_str or "fabric" in name.lower():
            fabric_types.append("Fabrics")
        if "textile" in types_str or "textile" in name.lower():
            fabric_types.append("Textiles")
        if "clothing" in types_str or "store" in types_str:
            fabric_types.append("Clothing")
        
        if not fabric_types:
            fabric_types = ["General Textiles"]

        rating_score = r.get("rating", 3.5)

        shops.append({
            "name": name,
            "address": address,
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "distance_km": round(distance_km, 2),
            "rating": rating_score,
            "fabric_types": fabric_types,
            "phone": "", 
            "opening_hours": "", 
            "website": "",
            "osm_id": r.get("id"),
            "source": "google_maps"
        })

    return shops


class NearbyShopAgent:
    """
    Nearby Textile Shop Recommendation Agent using Google Maps API.
    """
    def __init__(self):
        from langchain_core.prompts import ChatPromptTemplate
        self.llm = get_llm()
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are a smart search query parser. Extract the location and the fabric/shop requirement from the search query.\n"
                       "Respond ONLY with a valid JSON object containing exactly two keys: 'location' and 'fabric'.\n"
                       "If no specific location is mentioned, set 'location' to null.\n"
                       "If no specific fabric is mentioned, set 'fabric' to \"\".\n"
                       "Example 1: \"cotton shops in coimbatore\" -> {{\"location\": \"coimbatore\", \"fabric\": \"cotton shops\"}}\n"
                       "Example 2: \"denim\" -> {{\"location\": null, \"fabric\": \"denim\"}}\n"
                       "Example 3: \"mumbai\" -> {{\"location\": \"mumbai\", \"fabric\": \"\"}}"),
            ("human", "{query}")
        ])

    def parse_query(self, query: str) -> dict:
        if not query.strip():
            return {"location": None, "fabric": ""}
        try:
            chain = self.prompt | self.llm
            response = chain.invoke({"query": query})
            content = response.content if hasattr(response, "content") else str(response)
            if "{" in content:
                content = content[content.find("{"):content.rfind("}")+1]
            return json.loads(content)
        except Exception as e:
            logger.error(f"[NearbyShopAgent] LLM query parsing failed: {e}")
            return {"location": None, "fabric": query}

    def geocode(self, location: str) -> tuple[float, float]:
        """Geocode using Open-Meteo API to avoid Google billing requirements."""
        try:
            url = f"https://geocoding-api.open-meteo.com/v1/search?name={urllib.parse.quote(location)}&count=1&format=json"
            req = urllib.request.Request(url, headers={"User-Agent": "GarmentIQ/1.0"})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode())
                if data and "results" in data and len(data["results"]) > 0:
                    return float(data["results"][0]["latitude"]), float(data["results"][0]["longitude"])
        except Exception as e:
            logger.error(f"[NearbyShopAgent] Geocoding failed for {location}: {e}")
        return None, None

    def find_shops(
        self,
        lat: float,
        lon: float,
        radius_km: float = 5.0,
        query: str = "",
        limit: int = 20
    ) -> Dict[str, Any]:
        logger.info(f"[NearbyShopAgent] Searching shops near ({lat}, {lon}), radius={radius_km}km, query='{query}'")

        try:
            get_google_maps_key() # Fast fail if key is missing
        except ValueError as e:
            return {
                "shops": [],
                "total_found": 0,
                "data_source": "error",
                "summary": str(e),
                "search_lat": lat,
                "search_lon": lon,
                "radius_km": radius_km,
            }

        search_query = query
        if query:
            parsed = self.parse_query(query)
            logger.info(f"[NearbyShopAgent] Parsed query: {parsed}")
            if parsed.get("location"):
                geocoded_lat, geocoded_lon = self.geocode(parsed["location"])
                if geocoded_lat is not None and geocoded_lon is not None:
                    lat, lon = geocoded_lat, geocoded_lon
                    logger.info(f"[NearbyShopAgent] Geocoded location {parsed['location']} to ({lat}, {lon})")
            # For google text search, we can just pass the whole original query, or the extracted fabric + location
            # It's better to pass the original query because Google is smart, but we needed geocoded_lat to center the map.

        google_results = query_google_places(lat, lon, radius_km, query)

        shops = []
        data_source = "google_maps"
        if google_results:
            shops = parse_google_places(google_results, lat, lon)
            logger.info(f"[NearbyShopAgent] Found {len(shops)} shops from Google Places API")
            
        # Filter by radius (Google might return further results)
        shops = [s for s in shops if s.get("distance_km", 999) <= radius_km + 10.0]

        # Sort: primary by rating desc, secondary by distance asc
        shops.sort(key=lambda s: (-s.get("rating", 0), s.get("distance_km", 999)))

        # Limit results
        shops = shops[:limit]

        # Mark the top recommendation
        if shops:
            shops[0]["is_recommended"] = True
            for s in shops[1:]:
                s["is_recommended"] = False

        # Build AI-style summary
        top = shops[0] if shops else None
        if top:
            summary = (
                f"Found {len(shops)} textile shops. "
                f"**Top recommendation: {top['name']}** (rated {top['rating']}⭐), "
                f"only {top['distance_km']} km away."
            )
        else:
            summary = f"No shops found for your search."

        return {
            "shops": shops,
            "total_found": len(shops),
            "data_source": data_source,
            "summary": summary,
            "search_lat": lat,
            "search_lon": lon,
            "radius_km": radius_km,
        }
