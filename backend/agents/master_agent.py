import logging
import time
import asyncio
from typing import Dict, Any, Optional

from services.intent_classifier import IntentClassifier
from services.agent_router import AgentRouter
from services.response_merger import ResponseMerger

logger = logging.getLogger(__name__)

class MasterAgent:
    """
    The True Multi-Agent Orchestrator.
    Handles understanding intent, dynamic routing, concurrent/sequential execution,
    and response merging.
    """
    def __init__(self):
        self.classifier = IntentClassifier()
        self.router = AgentRouter()
        self.merger = ResponseMerger()

    async def _execute_agent(self, agent_name: str, instance: Any, query: str, context: str, session_id: Optional[str]) -> Dict[str, Any]:
        """
        Executes a single agent safely in an async thread to prevent blocking.
        Passes context if available from a previous sequence step.
        """
        try:
            # If the agent is NearbyShopAgent, it expects find_shops instead of answer
            if agent_name == "nearby_shop_agent":
                # Hardcoded default lat/lon since we don't have user context here,
                # but a real implementation would extract this from session or request
                # We'll pass the query to it so it can extract fabric requirements
                result = await asyncio.to_thread(
                    instance.find_shops, lat=11.1085, lon=77.3411, radius_km=5.0, fabric_query=query
                )
                
                # Format its result to match standard agent output
                shops = result.get("shops", [])
                shop_lines = "\n".join(
                    f"- **{s['name']}** ({s['distance_km']} km) — ⭐{s['rating']} — {', '.join(s['fabric_types'])}"
                    for s in shops[:5]
                )
                answer = f"{result.get('summary', '')}\n\n**Nearby Shops (top 5):**\n{shop_lines}\n\n➡️ Visit the **[Nearby Shops](/nearby-shops)** page for the full interactive map experience."
                return {
                    "answer": answer,
                    "confidence_score": 0.95,
                    "sources": [],
                    "metadata": [],
                    "retrieved_chunks": []
                }
            
            # Most agents use .answer(query)
            # If there's previous context, we prepend it to the query
            full_query = query
            if context:
                full_query = f"Previous context:\n{context}\n\nUser Query:\n{query}"
                
            # If the instance has an async answer method (future proofing)
            if hasattr(instance.answer, '__iscoroutinefunction__') and getattr(instance.answer, '__iscoroutinefunction__'):
                return await instance.answer(full_query, session_id=session_id)
            else:
                # Wrap sync method in to_thread
                # Some agents don't support session_id kwargs, so we introspect or try/except
                try:
                    return await asyncio.to_thread(instance.answer, full_query, session_id=session_id)
                except TypeError:
                    return await asyncio.to_thread(instance.answer, full_query)
        except Exception as e:
            logger.error(f"Agent {agent_name} failed: {e}")
            return {
                "answer": f"*[Agent {agent_name} encountered an error]*",
                "confidence_score": 0.0,
                "error": str(e)
            }

    async def process(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        start_time = time.time()
        
        # 1. Intent Detection
        plan = await self.classifier.classify(query)
        logger.info(f"Execution Plan: {plan.dict()}")

        if not plan.is_supported:
            return {
                "answer": "I'm sorry, I am a specialized Garment & Textile AI. I cannot answer queries outside this domain.",
                "confidence_score": 1.0,
                "sources": [],
                "metadata": [],
                "retrieved_chunks": [],
                "processing_time": round(time.time() - start_time, 2)
            }

        if plan.confidence < 0.6 and plan.clarification_needed:
            return {
                "answer": plan.clarification_needed,
                "confidence_score": plan.confidence,
                "sources": [],
                "metadata": [],
                "retrieved_chunks": [],
                "processing_time": round(time.time() - start_time, 2)
            }

        # 2. Agent Resolution
        agent_names = [step.agent_name for step in plan.sequence]
        resolved_sequence = self.router.resolve_sequence(agent_names)

        if not resolved_sequence:
            # Fallback to knowledge_chat_agent if router fails
            logger.warning("No agents resolved from plan, falling back to knowledge_chat_agent")
            resolved_sequence = self.router.resolve_sequence(["knowledge_chat_agent"])

        # 3. Agent Execution (Sequential chaining as requested)
        results = []
        invoked_names = []
        context_accumulator = ""

        for name, instance in resolved_sequence:
            logger.info(f"Executing: {name}")
            result = await self._execute_agent(name, instance, query, context_accumulator, session_id)
            results.append(result)
            invoked_names.append(name)
            
            # Pass output of this agent as context to the next agent
            context_accumulator += f"\n\nOutput from {name}:\n{result.get('answer', '')}"

        # 4. Response Merging
        final_response = self.merger.merge(results, invoked_names)
        final_response["processing_time"] = round(time.time() - start_time, 2)

        return final_response
