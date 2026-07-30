import { BrowserRouter, Routes, Route } from "react-router-dom"
import Layout from "./components/Layout/Layout"
import Chat from "./pages/Chat"
import Settings from "./pages/Settings"
import FabricRecommendation from "./pages/FabricRecommendation"
import FabricAgent from "./pages/FabricAgent"
import FabricComparison from "./pages/FabricComparison"
import DefectDetection from "./pages/DefectDetection"
import CostEstimation from "./pages/CostEstimation"
import Orchestrator from "./pages/Orchestrator"
import NearbyShops from "./pages/NearbyShops"
import ManufacturerAgent from "./pages/ManufacturerAgent"
import FabricCareGuide from "./pages/FabricCareGuide"

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Chat />} />
          <Route path="settings" element={<Settings />} />
          <Route path="fabric-recommendation" element={<FabricRecommendation />} />
          <Route path="fabric-agent" element={<FabricAgent />} />
          <Route path="fabric-comparison" element={<FabricComparison />} />
          <Route path="defect-detection" element={<DefectDetection />} />
          <Route path="cost-estimation" element={<CostEstimation />} />
          <Route path="orchestrator" element={<Orchestrator />} />
          <Route path="nearby-shops" element={<NearbyShops />} />
          <Route path="manufacturer-agent" element={<ManufacturerAgent />} />
          <Route path="fabric-care" element={<FabricCareGuide />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}


export default App

