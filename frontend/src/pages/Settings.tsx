import { useState, useEffect } from "react"
import { Settings as SettingsIcon, Sliders, Cpu, Eye, Save, RotateCcw, Check } from "lucide-react"

export default function Settings() {
  const [activeTab, setActiveTab] = useState<"general" | "ai" | "rag">("general")
  const [showSavedToast, setShowSavedToast] = useState(false)

  // Settings State
  const [theme, setTheme] = useState("dark")
  const [model, setModel] = useState("gemini-1.5-pro")
  const [orchestration, setOrchestration] = useState("orchestrator")
  const [temperature, setTemperature] = useState(0.3)
  const [systemPrompt, setSystemPrompt] = useState(
    "You are GarmentIQ, a cognitive textile expert assistant. Provide precise, fact-based references."
  )
  const [topK, setTopK] = useState(3)
  const [confidenceThreshold, setConfidenceThreshold] = useState(70)
  const [categories, setCategories] = useState({
    specs: true,
    quality: true,
    compliance: true,
    costs: false,
  })

  // Load from LocalStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem("setting_theme") || "dark"
    const savedModel = localStorage.getItem("setting_model") || "gemini-1.5-pro"
    const savedOrch = localStorage.getItem("setting_orchestration") || "orchestrator"
    const savedTemp = localStorage.getItem("setting_temp") || "0.3"
    const savedPrompt = localStorage.getItem("setting_prompt") || "You are GarmentIQ, a cognitive textile expert assistant. Provide precise, fact-based references."
    const savedTopK = localStorage.getItem("setting_topK") || "3"
    const savedThreshold = localStorage.getItem("setting_threshold") || "70"
    const savedCats = localStorage.getItem("setting_categories")

    setTheme(savedTheme)
    setModel(savedModel)
    setOrchestration(savedOrch)
    setTemperature(parseFloat(savedTemp))
    setSystemPrompt(savedPrompt)
    setTopK(parseInt(savedTopK))
    setConfidenceThreshold(parseInt(savedThreshold))
    if (savedCats) {
      try {
        setCategories(JSON.parse(savedCats))
      } catch (e) {
        console.error(e)
      }
    }
  }, [])

  const handleSave = () => {
    localStorage.setItem("setting_theme", theme)
    localStorage.setItem("setting_model", model)
    localStorage.setItem("setting_orchestration", orchestration)
    localStorage.setItem("setting_temp", temperature.toString())
    localStorage.setItem("setting_prompt", systemPrompt)
    localStorage.setItem("setting_topK", topK.toString())
    localStorage.setItem("setting_threshold", confidenceThreshold.toString())
    localStorage.setItem("setting_categories", JSON.stringify(categories))

    // Apply theme
    if (theme === "dark") {
      document.documentElement.classList.add("dark")
    } else if (theme === "light") {
      document.documentElement.classList.remove("dark")
    }

    setShowSavedToast(true)
    setTimeout(() => setShowSavedToast(false), 3000)
  }

  const handleReset = () => {
    setTheme("dark")
    setModel("gemini-1.5-pro")
    setOrchestration("orchestrator")
    setTemperature(0.3)
    setSystemPrompt("You are GarmentIQ, a cognitive textile expert assistant. Provide precise, fact-based references.")
    setTopK(3)
    setConfidenceThreshold(70)
    setCategories({
      specs: true,
      quality: true,
      compliance: true,
      costs: false,
    })
  }

  return (
    <div className="flex-1 h-full w-full p-8 md:p-12 overflow-y-auto relative">
      {/* Toast Notification */}
      {showSavedToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 bg-emerald-500 text-white px-4 py-3 rounded-xl shadow-lg animate-in fade-in slide-in-from-top-4 duration-300">
          <Check className="w-5 h-5" />
          <span className="font-semibold text-sm">Settings saved successfully!</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
          <div>
            <h1 className="text-3xl font-semibold text-foreground tracking-tight flex items-center gap-2">
              <SettingsIcon className="w-8 h-8 text-blue-500" />
              Settings
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage system behavior, retriever metrics, and assistant preferences.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary/50 hover:bg-secondary text-foreground text-sm font-medium border border-border/40 transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-md shadow-blue-500/10 transition-colors"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </div>

        {/* Layout: Sidebar Tabs + Content */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Tabs Navigation */}
          <div className="flex flex-row md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
            <button
              onClick={() => setActiveTab("general")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === "general"
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
              }`}
            >
              <Eye className="w-4 h-4" /> General
            </button>
            <button
              onClick={() => setActiveTab("ai")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === "ai"
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
              }`}
            >
              <Cpu className="w-4 h-4" /> AI Models
            </button>
            <button
              onClick={() => setActiveTab("rag")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === "rag"
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
              }`}
            >
              <Sliders className="w-4 h-4" /> RAG Parameters
            </button>
          </div>

          {/* Settings Panels */}
          <div className="md:col-span-3 space-y-6">
            {/* General Tab */}
            {activeTab === "general" && (
              <div className="p-6 bg-secondary/20 border border-border/40 rounded-2xl space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-foreground">Theme & Interface</h3>
                  <p className="text-xs text-muted-foreground mt-1">Configure user interface look and feel.</p>
                </div>
                <div className="space-y-3">
                  <span className="text-sm font-medium text-foreground block">Workspace Theme</span>
                  <div className="grid grid-cols-3 gap-3">
                    {["dark", "light"].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        className={`p-4 rounded-xl border border-border/40 text-center transition-all capitalize text-sm font-medium ${
                          theme === t
                            ? "bg-blue-600/10 border-blue-500/50 text-blue-400 font-semibold"
                            : "bg-secondary/35 text-muted-foreground hover:bg-secondary/50"
                        }`}
                      >
                        {t} Mode
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AI Models Tab */}
            {activeTab === "ai" && (
              <div className="p-6 bg-secondary/20 border border-border/40 rounded-2xl space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-foreground">Model Config</h3>
                  <p className="text-xs text-muted-foreground mt-1">Select and tune LLM options.</p>
                </div>

                {/* Model Selection */}
                <div className="space-y-2">
                  <label htmlFor="model-select" className="text-sm font-medium text-foreground block">Base Model</label>
                  <select
                    id="model-select"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-secondary/40 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="gemini-1.5-pro">Gemini 1.5 Pro (Recommended)</option>
                    <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                    <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                    <option value="gpt-4o">GPT-4o</option>
                  </select>
                </div>

                {/* Orchestration Mode */}
                <div className="space-y-2">
                  <label htmlFor="orchestration-select" className="text-sm font-medium text-foreground block">Orchestrator Routing Mode</label>
                  <select
                    id="orchestration-select"
                    value={orchestration}
                    onChange={(e) => setOrchestration(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-secondary/40 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="orchestrator">Orchestrator Mode (Multi-Agent Collaboration)</option>
                    <option value="single">Single Agent Mode (Direct Specialist Routing)</option>
                  </select>
                </div>

                {/* Temperature */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm font-medium">
                    <label htmlFor="temp-range" className="text-foreground">Temperature</label>
                    <span className="text-blue-400 font-mono">{temperature.toFixed(1)}</span>
                  </div>
                  <input
                    id="temp-range"
                    type="range"
                    min="0"
                    max="1.0"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                  <div className="flex justify-between text-xxs text-muted-foreground px-1">
                    <span>Precise / Fact</span>
                    <span>Creative / Fluent</span>
                  </div>
                </div>

                {/* System Prompt */}
                <div className="space-y-2">
                  <label htmlFor="sys-prompt" className="text-sm font-medium text-foreground block">System Prompt / Agent Persona</label>
                  <textarea
                    id="sys-prompt"
                    rows={4}
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    className="w-full p-4 rounded-xl border border-border/50 bg-secondary/40 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none font-mono"
                    placeholder="Enter agent persona guidelines..."
                  />
                </div>
              </div>
            )}

            {/* RAG Parameters Tab */}
            {activeTab === "rag" && (
              <div className="p-6 bg-secondary/20 border border-border/40 rounded-2xl space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-foreground">Retriever Tuning</h3>
                  <p className="text-xs text-muted-foreground mt-1">Fine-tune chunking retrieval metrics.</p>
                </div>

                {/* Top K documents */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm font-medium">
                    <label htmlFor="top-k" className="text-foreground">Top K Documents</label>
                    <span className="text-blue-400 font-mono">{topK} chunks</span>
                  </div>
                  <input
                    id="top-k"
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={topK}
                    onChange={(e) => setTopK(parseInt(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>

                {/* Confidence Threshold */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm font-medium">
                    <label htmlFor="confidence" className="text-foreground">Minimum Confidence Match</label>
                    <span className="text-blue-400 font-mono">{confidenceThreshold}%</span>
                  </div>
                  <input
                    id="confidence"
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={confidenceThreshold}
                    onChange={(e) => setConfidenceThreshold(parseInt(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>

                {/* Categories filtering */}
                <div className="space-y-3">
                  <span className="text-sm font-medium text-foreground block">Index Categories Included</span>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(categories).map(([key, val]) => (
                      <label
                        key={key}
                        className={`flex items-center gap-3 p-3 rounded-xl border border-border/40 cursor-pointer transition-all ${
                          val ? "bg-blue-600/10 border-blue-500/40 text-foreground" : "bg-secondary/10 text-muted-foreground"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={val}
                          onChange={() =>
                            setCategories((prev) => ({
                              ...prev,
                              [key]: !prev[key as keyof typeof categories],
                            }))
                          }
                          className="w-4 h-4 accent-blue-500"
                        />
                        <span className="text-sm capitalize font-medium">{key}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
