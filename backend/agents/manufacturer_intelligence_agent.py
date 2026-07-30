import logging
from typing import Dict, Any, List
from services.manufacturer_service import ManufacturerService
from services.manufacturer_ranker import ManufacturerRanker

logger = logging.getLogger(__name__)

class ManufacturerIntelligenceAgent:
    """
    Agent responsible for finding, ranking, and recommending verified manufacturers
    based on a recommended fabric.
    """
    def __init__(self):
        self.role = "Manufacturer Intelligence Specialist"
        self.service = ManufacturerService()
        self.ranker = ManufacturerRanker()

    def answer(self, fabric_query: str) -> Dict[str, Any]:
        logger.info(f"[{self.role}] Processing fabric query: {fabric_query}")
        
        # 1. Search for manufacturers producing this fabric
        matched_manufacturers = self.service.search_by_fabric(fabric_query)
        
        # 1.5 Deduplicate / Group branches
        grouped_dict = {}
        for m in matched_manufacturers:
            # Normalize name
            name = m.get("Company_Name", "Unknown").strip()
            # If a branch like KPR Mill Limited is found multiple times, we merge
            # We can simplify by removing trailing "Limited", "Pvt. Ltd.", etc. for grouping
            base_name = name.replace(" Limited", "").replace(" Pvt. Ltd.", "").replace(" (KPR Group)", "").strip().lower()
            
            if base_name not in grouped_dict:
                grouped_dict[base_name] = m.copy()
                grouped_dict[base_name]["Cities"] = {m.get("City", "Unknown").strip()}
            else:
                grouped_dict[base_name]["Cities"].add(m.get("City", "Unknown").strip())
                # Merge capacity
                existing_cap = grouped_dict[base_name].get("Manufacturing_Capacity", "")
                new_cap = m.get("Manufacturing_Capacity", "")
                if new_cap and new_cap not in existing_cap:
                    grouped_dict[base_name]["Manufacturing_Capacity"] = f"{existing_cap} | {new_cap}"
        
        # Reconstruct list with merged cities
        deduped_manufacturers = []
        import urllib.parse
        for base_name, m in grouped_dict.items():
            cities = list(m["Cities"])
            if len(cities) > 1:
                m["City"] = f"{', '.join(cities)} (Multiple Locations)"
            else:
                m["City"] = cities[0] if cities else "Unknown"
            
            # Generate GMaps link
            gmap_query = urllib.parse.quote_plus(f"{m.get('Company_Name')} {m.get('City')}")
            m["Google_Maps_Link"] = f"https://www.google.com/maps/search/?api=1&query={gmap_query}"
            
            deduped_manufacturers.append(m)
        
        # 2. Rank them based on capacity, certs, and relevance
        ranked_manufacturers = self.ranker.rank(fabric_query, deduped_manufacturers)
        
        # Take the top 10 minimum (or all if < 10)
        top_manufacturers = ranked_manufacturers[:10]
        
        if not top_manufacturers:
            return {
                "answer": "I couldn't find any verified manufacturers for this fabric in my database at this moment.",
                "manufacturer_cards": []
            }
            
        # 3. Generate summary text
        answer_lines = [
            "**[Manufacturer Intelligence Specialist]**\n",
            f"I have analyzed our global database and found **{len(ranked_manufacturers)}** verified manufacturers that specialize in producing **{fabric_query}**. Here are the top recommendations based on capacity, certifications, and quality:\n"
        ]
        
        for idx, m in enumerate(top_manufacturers, 1):
            answer_lines.append(f"{idx}. **{m['Company_Name']}** ({m['City']}, {m['Country']})")
            answer_lines.append(f"   - **Match Score:** {m.get('ai_match_score', 0)}%")
            answer_lines.append(f"   - **Capacity:** {m['Manufacturing_Capacity']}")
            answer_lines.append(f"   - **Certifications:** {m['Certifications'] if m['Certifications'] else 'N/A'}")
            answer_lines.append(f"   - **Reason:** {m.get('reason_for_recommendation', '')}\n")

        answer_lines.append("\n*You can view their detailed profiles and verify their capabilities below.*")
        
        return {
            "answer": "\n".join(answer_lines),
            "manufacturer_cards": top_manufacturers
        }
