import { useState, useRef } from "react"
import { Sparkles, GitBranch, Cpu, FileText, ArrowRight, ShieldCheck, HelpCircle, MapPin, Factory, Target, Info, ExternalLink, ImagePlus, Loader2 } from "lucide-react"
import ReactMarkdown from "react-markdown"
import { useNavigate } from "react-router-dom"
import { sendChatMessage, detectDefects } from "@/lib/api"

const ROUTE_MAP: Record<string, string> = {
  "fabric_recommendation_agent": "/fabric-recommendation",
  "fabric_compare_agent": "/fabric-comparison",
  "defect_detection_agent": "/defect-detection",
  "cost_estimation_agent": "/cost-estimation",
  "fabric_advisor_agent": "/fabric-agent",
  "knowledge_chat_agent": "/",
  "nearby_shop_agent": "/nearby-shops",
  "manufacturer_intelligence_agent": "/manufacturer-agent",
  "fabric_care_agent": "/fabric-care",
}

function DefectGridOverlay({ grid, gridW, gridH }: { grid: number[][]; gridW: number; gridH: number }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${gridW}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${gridH}, minmax(0, 1fr))`,
      }}
    >
      {grid.map((row, rIdx) =>
        row.map((cell, cIdx) => (
          <div
            key={`${rIdx}-${cIdx}`}
            className={`border-[0.5px] border-black/10 transition-all ${
              cell === 1
                ? "bg-red-600/50 border-red-600/70 shadow-[inset_0_0_3px_rgba(220,38,38,0.6)]"
                : ""
            }`}
          />
        ))
      )}
    </div>
  )
}

export default function Orchestrator() {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<"combined" | "specialists" | "rag">("combined")

  // API Response States
  const [result, setResult] = useState<{
    answer: string
    agentsInvoked: string[]
    individualResponses: Record<string, string>
    retrievedChunks: string[]
    sources: string[]
    manufacturerCards?: any[]
    defectInfo?: any
  } | null>(null)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    setIsLoading(true)
    setResult(null)
    setActiveTab("combined")
    
    const localUrl = URL.createObjectURL(file)
    
    try {
      const response = await detectDefects(file)
      setResult({
        answer: response.has_defect 
          ? `**Defect detected!** ${response.defect_percentage}% of the fabric surface has anomalies. See details in the interactive grid overlay below.`
          : `**No defects detected.** The fabric surface appears to be clean according to statistical anomaly detection.`,
        agentsInvoked: ["defect_detection_agent"],
        individualResponses: {
          "defect_detection_agent": "Image analysis completed using statistical anomaly detection pipeline."
        },
        retrievedChunks: [],
        sources: [],
        defectInfo: {
          filename: file.name,
          has_defect: response.has_defect,
          defect_percentage: response.defect_percentage,
          grid: response.grid,
          grid_w: response.grid_w,
          grid_h: response.grid_h,
          image_url: localUrl
        }
      })
    } catch (err: any) {
      console.error("Upload error:", err)
      setResult({
        answer: `*Error analyzing image: ${err.message}*`,
        agentsInvoked: [],
        individualResponses: {},
        retrievedChunks: [],
        sources: []
      })
    } finally {
      setIsLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const presets = [
    {
      title: "Fabric Recommendation",
      desc: "Suggest fabric for a wedding sherwani.",
      query: "Suggest fabric for a wedding sherwani.",
    },
    {
      title: "Fabric Comparison",
      desc: "Compare Cotton vs Linen properties and cost.",
      query: "Compare Cotton vs Linen.",
    },
    {
      title: "Defect Analysis",
      desc: "Analyze sample image 001-003.png for defects.",
      query: "Analyze sample image 001-003.png for fabric defects.",
    },
    {
      title: "Cost Estimation",
      desc: "Estimate manufacturing cost for 500 Cotton T-Shirts.",
      query: "Estimate cost for 500 Cotton T-Shirts.",
    },
    {
      title: "Fabric Advisor",
      desc: "Explain GSM and Yarn Count difference.",
      query: "Explain GSM and Yarn Count.",
    },
    {
      title: "Knowledge Assistant",
      desc: "Explain OEKO-TEX certification standard.",
      query: "Explain OEKO-TEX certification.",
    },
  ]

  const handleRun = async (customQuery?: string) => {
    const textToRun = (customQuery !== undefined ? customQuery : query).trim()
    if (!textToRun || isLoading) return

    setQuery(textToRun)
    setIsLoading(true)
    setResult(null)

    try {
      const response = await sendChatMessage(textToRun)
      
      const invoked = response.agents_invoked || []
      if (invoked.length === 1 && ROUTE_MAP[invoked[0]]) {
        // Redirect to specialized agent page and pass the response so it doesn't have to refetch if supported
        navigate(ROUTE_MAP[invoked[0]], { 
          state: { 
            prefillQuery: textToRun,
            orchestratorResult: response 
          } 
        })
        return
      }

      setResult({
        answer: response.answer,
        agentsInvoked: invoked,
        individualResponses: response.individual_responses || {},
        retrievedChunks: response.retrieved_chunks || [],
        sources: response.sources || [],
        manufacturerCards: response.manufacturer_cards || [],
      })
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  // All available system specialized agents
  const systemAgents = [
    { id: "fabric_recommendation_agent", name: "Fabric Recommendation", desc: "Garment-to-fabric matches" },
    { id: "fabric_compare_agent", name: "Fabric Comparison", desc: "Side-by-side attribute analysis" },
    { id: "defect_detection_agent", name: "Defect Detection", desc: "Quality checks & anomaly fixes" },
    { id: "cost_estimation_agent", name: "Cost Estimator", desc: "Production billing & estimation" },
    { id: "fabric_advisor_agent", name: "Fabric Advisor", desc: "Textile terminology & specs" },
    { id: "knowledge_chat_agent", name: "Knowledge Assistant", desc: "Certifications & compliance RAG" },
  ]

  return (
    <div className="flex-1 h-full w-full p-8 md:p-12 overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-border/40 pb-6">
          <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center gap-2">
            <GitBranch className="w-8 h-8 text-blue-500" />
            Orchestrator AI
          </h1>
          <p className="text-muted-foreground mt-2">
            Input a multi-step query to see the Orchestrator split responsibilities, invoke specialized agents, and synthesize a single cohesive response.
          </p>
        </div>

        {/* Playground Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Input area */}
            <div className="p-5 bg-secondary/20 border border-border/40 rounded-2xl space-y-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-blue-400" />
                Query Playground
              </h3>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask a multi-agent query..."
                rows={4}
                className="w-full p-3 rounded-xl border border-border/50 bg-secondary/40 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleRun()}
                  disabled={!query.trim() || isLoading}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors shadow-md shadow-blue-500/10 flex items-center justify-center gap-1.5"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Run Multi-Agent Query"}
                </button>
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  className="hidden" 
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  className="px-4 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-medium text-sm transition-colors flex items-center justify-center border border-border"
                  title="Upload image for defect detection"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Presets */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Multi-Agent Presets</span>
              <div className="space-y-2.5">
                {presets.map((preset, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleRun(preset.query)}
                    className="p-3.5 rounded-xl border border-border/20 bg-secondary/15 hover:bg-secondary/35 cursor-pointer transition-colors space-y-1"
                  >
                    <span className="text-xs font-semibold text-foreground block">{preset.title}</span>
                    <span className="text-xxs text-muted-foreground block leading-relaxed">{preset.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Visualization & Results */}
          <div className="lg:col-span-2 space-y-8">
            {/* Visual routing graph */}
            <div className="p-6 bg-secondary/25 border border-border/40 rounded-3xl space-y-6">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Cpu className="w-4.5 h-4.5 text-blue-400" />
                Orchestrator Execution Graph
              </h3>

              {/* Execution Flow Diagram */}
              <div className="flex flex-col items-center justify-center p-4 border border-border/20 bg-background/40 rounded-2xl relative overflow-hidden">
                {/* Visual links */}
                <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 relative z-10 w-full justify-between py-4 px-2">
                  
                  {/* Orchestrator node */}
                  <div className="flex-shrink-0 flex flex-col items-center">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg border transition-all ${
                      isLoading ? "bg-blue-600 border-blue-400 animate-pulse text-white scale-105" : "bg-blue-600/10 border-blue-500/30 text-blue-400"
                    }`}>
                      <GitBranch className="w-8 h-8" />
                    </div>
                    <span className="text-xs font-semibold text-foreground mt-2">Orchestrator AI</span>
                  </div>

                  {/* Branches of domain agents */}
                  <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-3">
                    {systemAgents.map((agent) => {
                      const isInvoked = result?.agentsInvoked.includes(agent.id)
                      return (
                        <div
                          key={agent.id}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            isInvoked
                              ? "bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.15)]"
                              : "bg-secondary/15 border-border/10 opacity-40"
                          }`}
                        >
                          <span className={`text-xxs font-bold block truncate ${isInvoked ? "text-emerald-400" : "text-muted-foreground"}`}>
                            {agent.name}
                          </span>
                          <span className="text-3xs text-muted-foreground block truncate mt-0.5">{agent.desc}</span>
                        </div>
                      )
                    })}
                  </div>

                  {/* Synthesizer node */}
                  <div className="flex-shrink-0 flex flex-col items-center">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-all ${
                      result ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-400" : "bg-secondary/15 border-border/10 opacity-30"
                    }`}>
                      <ShieldCheck className="w-8 h-8" />
                    </div>
                    <span className="text-xs font-semibold text-foreground mt-2">Synthesizer</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Results Viewer */}
            {result ? (
              <div className="border border-border/40 rounded-3xl bg-secondary/15 overflow-hidden">
                {/* Tabs */}
                <div className="flex border-b border-border/40 bg-secondary/35">
                  <button
                    onClick={() => setActiveTab("combined")}
                    className={`flex-1 py-3 text-xs font-medium border-b-2 transition-all ${
                      activeTab === "combined"
                        ? "border-blue-500 text-foreground font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Combined Response
                  </button>
                  <button
                    onClick={() => setActiveTab("specialists")}
                    className={`flex-1 py-3 text-xs font-medium border-b-2 transition-all ${
                      activeTab === "specialists"
                        ? "border-blue-500 text-foreground font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Specialist Outputs
                  </button>
                  <button
                    onClick={() => setActiveTab("rag")}
                    className={`flex-1 py-3 text-xs font-medium border-b-2 transition-all ${
                      activeTab === "rag"
                        ? "border-blue-500 text-foreground font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    RAG Knowledge Context
                  </button>
                </div>

                {/* Tab Contents */}
                <div className="p-6">
                  {activeTab === "combined" && (
                    <div className="space-y-6 text-foreground/90">
                      <div className="prose prose-base dark:prose-invert max-w-none">
                        <ReactMarkdown>{result.answer}</ReactMarkdown>
                      </div>

                      {/* Defect Image Viewer Integration */}
                      {result.defectInfo && (
                        <div className="mt-6">
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                            <ShieldCheck className="w-4.5 h-4.5 text-blue-400" />
                            Defect Analysis Overlay
                          </h4>
                          <div className="relative inline-block border border-border/40 rounded-2xl shadow-sm bg-background/50">
                            <img 
                              src={result.defectInfo.image_url} 
                              alt="Fabric sample" 
                              className="max-w-md w-full rounded-2xl object-contain opacity-90"
                            />
                            {result.defectInfo.grid && (
                              <DefectGridOverlay 
                                grid={result.defectInfo.grid} 
                                gridW={result.defectInfo.grid_w} 
                                gridH={result.defectInfo.grid_h} 
                              />
                            )}
                          </div>
                        </div>
                      )}

                      {/* Manufacturer Cards Integration */}
                      {result.manufacturerCards && result.manufacturerCards.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-border/40">
                          <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                            <Factory className="w-5 h-5 text-indigo-400" />
                            Verified Manufacturers for this Fabric
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {result.manufacturerCards.map((mfg: any, idx: number) => (
                              <div key={idx} className="bg-secondary/30 border border-border rounded-2xl p-5 hover:bg-secondary/50 transition-colors">
                                <div className="flex justify-between items-start mb-3">
                                  <div>
                                    <h5 className="font-bold text-foreground text-lg">{mfg.Company_Name}</h5>
                                    <div className="flex items-center text-xs text-muted-foreground mt-1 gap-1">
                                      <MapPin className="w-3.5 h-3.5" />
                                      {mfg.City}, {mfg.Country}
                                    </div>
                                  </div>
                                  <div className="flex flex-col items-end">
                                    <div className="relative flex items-center justify-center w-12 h-12">
                                      <svg className="w-full h-full transform -rotate-90">
                                        <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-secondary" />
                                        <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent"
                                          strokeDasharray="125.6" strokeDashoffset={125.6 - (125.6 * mfg.ai_match_score) / 100}
                                          className="text-emerald-500" />
                                      </svg>
                                      <span className="absolute text-xs font-bold text-emerald-400">{mfg.ai_match_score}%</span>
                                    </div>
                                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground mt-1 font-semibold">Match Score</span>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3 mb-4">
                                  <div className="bg-background/50 rounded-lg p-2.5">
                                    <span className="text-xs text-muted-foreground block mb-1">Capacity</span>
                                    <span className="text-sm font-semibold text-foreground truncate block" title={mfg.Manufacturing_Capacity}>{mfg.Manufacturing_Capacity}</span>
                                  </div>
                                  <div className="bg-background/50 rounded-lg p-2.5">
                                    <span className="text-xs text-muted-foreground block mb-1">Certifications</span>
                                    <span className="text-sm font-semibold text-foreground truncate block" title={mfg.Certifications}>{mfg.Certifications || 'Standard'}</span>
                                  </div>
                                </div>

                                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-4">
                                  <p className="text-xs text-blue-100 flex gap-2 items-start">
                                    <Sparkles className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                                    <span>{mfg.reason_for_recommendation}</span>
                                  </p>
                                </div>

                                <div className="flex gap-2">
                                  <button className="flex-1 bg-secondary text-foreground hover:bg-secondary/80 py-2 rounded-xl text-xs font-semibold flex justify-center items-center gap-1.5 transition-colors">
                                    <Info className="w-3.5 h-3.5" />
                                    View Details
                                  </button>
                                  <a href={mfg.Website ? `https://${mfg.Website}` : '#'} target="_blank" rel="noreferrer" 
                                    className="flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-xl text-xs font-semibold flex justify-center items-center gap-1.5 transition-colors">
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Website
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "specialists" && (
                    <div className="space-y-4">
                      {Object.entries(result.individualResponses).map(([agentId, val]) => {
                        const agentDetails = systemAgents.find((a) => a.id === agentId) || { name: agentId, desc: "" }
                        return (
                          <div key={agentId} className="p-4 bg-secondary/30 border border-border/40 rounded-xl space-y-2">
                            <div className="flex justify-between items-center border-b border-border/10 pb-2">
                              <span className="text-xs font-bold text-blue-400 capitalize">{agentDetails.name}</span>
                              <span className="text-3xs text-muted-foreground uppercase tracking-wider font-semibold">Active Agent Node</span>
                            </div>
                            <div className="text-sm text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap mt-2">
                              {val}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {activeTab === "rag" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-border/10 pb-2 mb-3">
                        <span className="text-xs font-semibold text-foreground">Retrieved context references:</span>
                        <span className="text-3xs text-muted-foreground uppercase font-bold">ChromaDB index</span>
                      </div>
                      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                        {result.retrievedChunks.map((chunk, idx) => (
                          <div key={idx} className="p-3 bg-secondary/40 border border-border/30 rounded-xl space-y-2 text-xxs font-mono text-foreground/85 leading-relaxed whitespace-pre-wrap">
                            {chunk}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              !isLoading && (
                <div className="p-12 text-center bg-secondary/10 border border-border/20 rounded-3xl flex flex-col items-center justify-center gap-3">
                  <HelpCircle className="w-12 h-12 text-muted-foreground/45" />
                  <span className="text-sm font-semibold text-muted-foreground">No Query Executed Yet</span>
                  <span className="text-xs text-muted-foreground/75 max-w-xs">Submit a custom query or select a preset to visually watch the orchestrator analyze, route, and solve it.</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
