from agents.fabric_agent import FabricAgent
from agents.manufacturer_agent import ManufacturerAgent
from agents.supplier_agent import SupplierAgent
from agents.quality_agent import QualityAgent
from agents.capability_agent import CapabilityAgent
from agents.evidence_agent import EvidenceAgent

from router.router import AgentRouter


class CoordinatorAgent:

    def __init__(self):

        self.router = AgentRouter()

        self.fabric = FabricAgent()
        self.manufacturer = ManufacturerAgent()
        self.supplier = SupplierAgent()
        self.quality = QualityAgent()
        self.capability = CapabilityAgent()
        self.evidence = EvidenceAgent()

    def answer(self, question):

        selected_agent = self.router.route(question).strip().lower()

        print(f"\nSelected Agent : {selected_agent}")

        if selected_agent == "fabric":
            return self.fabric.answer(question)

        elif selected_agent == "manufacturer":
            return self.manufacturer.answer(question)

        elif selected_agent == "supplier":
            return self.supplier.answer(question)

        elif selected_agent == "quality":
            return self.quality.answer(question)

        elif selected_agent == "capability":
            return self.capability.answer(question)

        else:
            return self.evidence.answer(question)