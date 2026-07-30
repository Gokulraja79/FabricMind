import logging
from typing import Dict, Type, Any

logger = logging.getLogger(__name__)

class AgentRegistry:
    """
    A central registry for all specialized agents.
    Follows the Singleton pattern to allow dynamic registration across the app.
    """
    _registry: Dict[str, Type[Any]] = {}

    @classmethod
    def register(cls, name: str, agent_class: Type[Any]) -> None:
        if name in cls._registry:
            logger.warning(f"Agent '{name}' is already registered. Overwriting.")
        cls._registry[name] = agent_class
        logger.info(f"Successfully registered agent: {name}")

    @classmethod
    def get_agent_class(cls, name: str) -> Type[Any]:
        if name not in cls._registry:
            raise ValueError(f"Agent '{name}' is not registered.")
        return cls._registry[name]
    
    @classmethod
    def get_all_registered(cls) -> Dict[str, Type[Any]]:
        return cls._registry.copy()
