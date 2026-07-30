import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { fabricAgentQuery } from "@/lib/api"
import {
  Shirt, Zap, Droplets, Shield, DollarSign, Wind,
  Sparkles, Loader2, RefreshCcw, ChevronDown, Heart,
  Send, Copy, Check, Scissors, Leaf, Dna, Waves,
  LayoutGrid, MessageSquare
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────────
interface QueryResult {
  id: string
  input: string
  fabric_name: string
  reasons: string[]
  raw_answer: string
  confidence_score: number
  timestamp: Date
}

// ─── Constants ────────────────────────────────────────────────────────────────────
const GARMENT_OPTIONS = [
  "Sports T-shirt", "Casual T-shirt", "Jeans", "Dress Shirt", "Blouse",
  "Trousers", "Jacket", "Hoodie", "Leggings", "Suit", "Swimwear",
  "Underwear", "Baby wear", "Evening Gown", "Saree", "Kurta", "Activewear"
]
const SEASON_OPTIONS = ["All Season", "Summer", "Winter", "Spring", "Autumn"]
const LEVEL_OPTIONS = ["Low", "Medium", "High", "Very High"]
const BUDGET_OPTIONS = ["Low (Economy)", "Medium (Standard)", "High (Premium)"]

const REASON_ICONS = [Zap, Droplets, Shield, DollarSign, Wind, Leaf, Heart, Scissors, Dna, Waves]

// Fabric image map — keys match fabric_name from the dataset
const FABRIC_IMAGES: Record<string, string> = {
  "Cotton Jersey":           "/fabrics/cotton_jersey.png",
  "Cotton Rib":              "/fabrics/cotton_jersey.png",
  "Cotton Poplin":           "/fabrics/cotton_jersey.png",
  "French Terry":            "/fabrics/cotton_jersey.png",
  "Chambray":                "/fabrics/cotton_jersey.png",
  "Terry Cloth":             "/fabrics/cotton_jersey.png",
  "Denim":                   "/fabrics/denim.png",
  "Canvas":                  "/fabrics/canvas.png",
  "Linen":                   "/fabrics/linen.png",
  "Hemp Twill":              "/fabrics/linen.png",
  "Silk Satin":              "/fabrics/silk_satin.png",
  "Organza":                 "/fabrics/silk_satin.png",
  "Burnout Velvet":          "/fabrics/silk_satin.png",
  "Rayon Challis":           "/fabrics/silk_satin.png",
  "Tencel Lyocell":          "/fabrics/silk_satin.png",
  "Wool Flannel":            "/fabrics/wool_flannel.png",
  "Cashmere Knit":           "/fabrics/wool_flannel.png",
  "Tweed":                   "/fabrics/tweed.png",
  "Fleece":                  "/fabrics/fleece.png",
  "Polar Fleece":            "/fabrics/fleece.png",
  "Velvet":                  "/fabrics/velvet.png",
  "Polyester Interlock":     "/fabrics/mesh.png",
  "Nylon Ripstop":           "/fabrics/mesh.png",
  "Mesh":                    "/fabrics/mesh.png",
  "Bamboo Jersey":           "/fabrics/bamboo_jersey.png",
  "Modal Jersey":            "/fabrics/bamboo_jersey.png",
  "Spandex Blend Jersey":    "/fabrics/spandex.png",
  "Ponte de Roma":           "/fabrics/spandex.png",
  "Faux Leather":            "/fabrics/canvas.png",
  "Corduroy":                "/fabrics/corduroy.png",
};

function getFabricImage(name: string): string {
  if (!name) return "/fabrics/cotton_jersey.png";
  if (FABRIC_IMAGES[name]) return FABRIC_IMAGES[name];
  for (const key of Object.keys(FABRIC_IMAGES)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return FABRIC_IMAGES[key];
  }
  return "/fabrics/cotton_jersey.png";
}

const QUICK_PRESETS = [
  {
    label: "Sports T-shirt",
    emoji: "⚡",
    query: "Recommend the best fabric for a sports t-shirt",
    params: { garment_type: "Sports T-shirt", season: "All Season", stretchability: "High", moisture_absorption: "High", comfort: "High", budget: "Medium (Standard)" }
  },
  {
    label: "Evening Gown",
    emoji: "✨",
    query: "Recommend the best fabric for an elegant evening gown",
    params: { garment_type: "Evening Gown", season: "Summer", stretchability: "Low", moisture_absorption: "Low", comfort: "High", budget: "High (Premium)" }
  },
  {
    label: "Winter Jacket",
    emoji: "🛡️",
    query: "Recommend the best fabric for a warm winter jacket",
    params: { garment_type: "Jacket", season: "Winter", durability: "High", moisture_absorption: "Medium", comfort: "High", budget: "Medium (Standard)" }
  },
  {
    label: "Baby Wear",
    emoji: "💚",
    query: "Recommend the safest and most comfortable fabric for baby clothing",
    params: { garment_type: "Baby wear", season: "All Season", stretchability: "High", moisture_absorption: "High", comfort: "Very High", budget: "Low (Economy)" }
  },
  {
    label: "Denim Jeans",
    emoji: "👖",
    query: "Recommend the best fabric for durable everyday jeans",
    params: { garment_type: "Jeans", season: "All Season", durability: "High", stretchability: "Low", comfort: "Medium", budget: "Medium (Standard)" }
  },
  {
    label: "Swimwear",
    emoji: "🏊",
    query: "Recommend the best fabric for swimwear that dries quickly",
    params: { garment_type: "Swimwear", season: "Summer", stretchability: "Very High", moisture_absorption: "High", durability: "High", budget: "Medium (Standard)" }
  },
]

// ─── FilterSelect ─────────────────────────────────────────────────────────────────
function FilterSelect({ label, icon: Icon, options, value, onChange }: {
  label: string; icon: React.ElementType; options: string[]; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        <Icon className="w-3 h-3" /> {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full appearance-none bg-secondary/40 border border-border/60 rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/20 pr-7 cursor-pointer transition-all"
        >
          <option value="">Any</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  )
}

// ─── Result Card ──────────────────────────────────────────────────────────────────
function ResultCard({ result, index }: { result: QueryResult; index: number }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    const text = `Fabric: ${result.fabric_name}\n\nReason:\n${result.reasons.map(r => `• ${r}`).join("\n")}`
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const accentColors = [
    { border: "border-violet-500/40", badge: "bg-violet-500/10 text-violet-300 border-violet-500/20" },
    { border: "border-blue-500/40", badge: "bg-blue-500/10 text-blue-300 border-blue-500/20" },
    { border: "border-emerald-500/40", badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
    { border: "border-amber-500/40", badge: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  ]
  const color = accentColors[index % accentColors.length]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`relative bg-secondary/10 border ${color.border} rounded-2xl overflow-hidden shadow-xl`}
    >
      <div className="h-1 w-full bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-500" />
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Shirt className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${color.badge}`}>
                  AI Recommendation
                </span>
                {result.confidence_score > 0 && (
                  <span className="text-xs text-muted-foreground">{Math.round(result.confidence_score * 100)}% match</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">"{result.input}"</p>
            </div>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-lg px-2.5 py-1.5 transition-all shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        {/* Output: Fabric Name */}
        <div className="mb-5">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <LayoutGrid className="w-3 h-3" /> Output
          </div>
          <div className="bg-gradient-to-br from-secondary/60 to-secondary/30 border border-border/60 rounded-xl px-4 py-3 flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-border/60 shrink-0 shadow-inner bg-secondary/50">
              <img
                src={getFabricImage(result.fabric_name)}
                alt={result.fabric_name}
                className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/fabrics/cotton_jersey.png"
                }}
              />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground leading-tight">
                {result.fabric_name || "See full details below"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">Recommended Material</p>
            </div>
          </div>
        </div>

        {/* Reason: Bullet Points */}
        {result.reasons.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" /> Reason
            </div>
            <div className="space-y-2">
              {result.reasons.map((reason, i) => {
                const Icon = REASON_ICONS[i % REASON_ICONS.length]
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08, duration: 0.3 }}
                    className="flex items-start gap-3 bg-secondary/30 border border-border/40 rounded-xl px-4 py-2.5"
                  >
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${color.badge} border`}>
                      <Icon className="w-3 h-3" />
                    </div>
                    <p className="text-sm text-foreground/90 leading-relaxed">{reason}</p>
                  </motion.div>
                )
              })}
            </div>
          </div>
        )}

        {/* Fallback raw text */}
        {result.reasons.length === 0 && result.raw_answer && (
          <div className="mt-4 bg-secondary/20 border border-border/40 rounded-xl p-4">
            <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
              {result.raw_answer.replace(/\*\*\[.*?\]\*\*\n\n/, "")}
            </p>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-border/30">
          <p className="text-xs text-muted-foreground/60">
            {result.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────────
export default function FabricAgent() {
  const [query, setQuery] = useState("")
  const [garmentType, setGarmentType] = useState("")
  const [season, setSeason] = useState("")
  const [comfort, setComfort] = useState("")
  const [durability, setDurability] = useState("")
  const [stretchability, setStretchability] = useState("")
  const [moistureAbsorption, setMoistureAbsorption] = useState("")
  const [budget, setBudget] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [results, setResults] = useState<QueryResult[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const applyPreset = (preset: typeof QUICK_PRESETS[0]) => {
    setQuery(preset.query)
    setGarmentType(preset.params.garment_type || "")
    setSeason(preset.params.season || "")
    setStretchability((preset.params as Record<string, string>).stretchability || "")
    setMoistureAbsorption((preset.params as Record<string, string>).moisture_absorption || "")
    setComfort(preset.params.comfort || "")
    setDurability((preset.params as Record<string, string>).durability || "")
    setBudget(preset.params.budget || "")
  }

  const handleSubmit = async () => {
    if (!query.trim()) return
    setLoading(true)
    setError("")
    try {
      const res = await fabricAgentQuery({
        query: query.trim(),
        garment_type: garmentType,
        season,
        comfort,
        durability,
        stretchability,
        moisture_absorption: moistureAbsorption,
        budget,
      })
      setResults(prev => [{
        id: Date.now().toString(),
        input: query.trim(),
        fabric_name: res.fabric_name,
        reasons: res.reasons,
        raw_answer: res.raw_answer,
        confidence_score: res.confidence_score,
        timestamp: new Date(),
      }, ...prev])
      setQuery("")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to get recommendation. Is the backend running?")
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit() }
  }

  const handleReset = () => {
    setQuery(""); setGarmentType(""); setSeason(""); setComfort("")
    setDurability(""); setStretchability(""); setMoistureAbsorption(""); setBudget(""); setError("")
  }

  const activeFilters = [garmentType, season, comfort && `Comfort: ${comfort}`, durability && `Dura: ${durability}`, stretchability && `Stretch: ${stretchability}`, moistureAbsorption && `Moisture: ${moistureAbsorption}`, budget].filter(Boolean) as string[]

  return (
    <div className="flex h-full overflow-hidden bg-background">

      {/* ── Left Panel ───────────────────────────────────────────────────────── */}
      <aside className="w-80 shrink-0 border-r border-border bg-secondary/5 flex flex-col overflow-y-auto">

        {/* Header */}
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Shirt className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Fabric Agent</h1>
              <p className="text-xs text-muted-foreground">AI-Powered Recommendations</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Describe your garment and the AI agent evaluates fabric properties across 7 key factors to suggest the perfect match.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="p-4 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-violet-400" /> Quick Examples
          </p>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.label}
                onClick={() => applyPreset(preset)}
                className="group flex flex-col items-center gap-2 bg-secondary/20 hover:bg-secondary/50 border border-border hover:border-violet-500/30 rounded-xl px-2 py-3 transition-all duration-200 text-center"
              >
                <span className="text-lg leading-none">{preset.emoji}</span>
                <span className="text-xs text-muted-foreground group-hover:text-foreground font-medium leading-tight transition-colors">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 7 Factor Filters (collapsible) */}
        <div className="p-4 flex flex-col gap-1">
          <button
            onClick={() => setShowFilters(f => !f)}
            className="flex items-center justify-between w-full text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 hover:text-foreground transition-colors py-1"
          >
            <span className="flex items-center gap-1.5">
              <LayoutGrid className="w-3 h-3 text-violet-400" /> 7 Key Factors (Optional)
            </span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-3 pt-1">
                  <FilterSelect label="Garment Type" icon={Shirt} options={GARMENT_OPTIONS} value={garmentType} onChange={setGarmentType} />
                  <FilterSelect label="Season" icon={Wind} options={SEASON_OPTIONS} value={season} onChange={setSeason} />
                  <FilterSelect label="Comfort" icon={Heart} options={LEVEL_OPTIONS} value={comfort} onChange={setComfort} />
                  <FilterSelect label="Durability" icon={Shield} options={LEVEL_OPTIONS} value={durability} onChange={setDurability} />
                  <FilterSelect label="Stretchability" icon={Zap} options={LEVEL_OPTIONS} value={stretchability} onChange={setStretchability} />
                  <FilterSelect label="Moisture Absorption" icon={Droplets} options={LEVEL_OPTIONS} value={moistureAbsorption} onChange={setMoistureAbsorption} />
                  <FilterSelect label="Budget" icon={DollarSign} options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />
                  <button
                    onClick={handleReset}
                    className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary/30 hover:bg-secondary/60 rounded-lg px-3 py-2 transition-all mt-1"
                  >
                    <RefreshCcw className="w-3 h-3" /> Clear All
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 7 Factors legend */}
        <div className="mt-auto p-4 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Evaluates</p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { icon: Shirt, label: "Garment Type" },
              { icon: Wind, label: "Season" },
              { icon: DollarSign, label: "Cost" },
              { icon: Heart, label: "Comfort" },
              { icon: Shield, label: "Durability" },
              { icon: Zap, label: "Stretchability" },
              { icon: Droplets, label: "Moisture" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="w-3 h-3 text-violet-400/70 shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* ── Right Panel ──────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Query Input */}
        <div className="p-5 border-b border-border bg-secondary/5">
          <div className="max-w-3xl mx-auto">
            <div className="relative">
              <textarea
                ref={textareaRef}
                id="fabric-query-input"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. Sports T-shirt  ·  Winter jacket for hiking  ·  Soft and safe baby clothing..."
                rows={2}
                className="w-full resize-none bg-secondary/40 border border-border/80 rounded-2xl px-5 py-4 pr-14 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/20 transition-all leading-relaxed"
              />
              <button
                id="fabric-agent-submit"
                onClick={handleSubmit}
                disabled={loading || !query.trim()}
                className="absolute right-3 bottom-3 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-lg shadow-violet-500/20"
              >
                {loading
                  ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                  : <Send className="w-4 h-4 text-white" />
                }
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 gap-3">
              <p className="text-xs text-muted-foreground/60 shrink-0">Enter to send · Shift+Enter for new line</p>
              {activeFilters.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {activeFilters.map(tag => (
                    <span key={tag} className="text-xs bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-full px-2 py-0.5">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-5 mt-4 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-sm text-rose-400"
            >
              ⚠️ {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results area */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="max-w-3xl mx-auto space-y-5">

            {/* Empty state */}
            {results.length === 0 && !loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center min-h-[400px] text-center py-16"
              >
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center">
                    <Shirt className="w-12 h-12 text-violet-400" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 flex items-center justify-center shadow-lg">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-3">Fabric Recommendation Agent</h2>
                <p className="text-muted-foreground max-w-sm leading-relaxed mb-8 text-sm">
                  Type a garment name or description above, or click a Quick Example on the left.
                  The AI agent evaluates <strong className="text-foreground">7 key fabric factors</strong> and returns the best match.
                </p>

                {/* Demo card */}
                <div className="bg-secondary/20 border border-border rounded-2xl p-5 max-w-sm text-left w-full">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Example</p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-violet-400 uppercase tracking-wide w-14 shrink-0">Input</span>
                      <span className="text-sm text-foreground bg-secondary/40 border border-border/60 rounded-lg px-3 py-1.5">Sports T-shirt</span>
                    </div>
                    <div className="border-t border-border/40 pt-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-violet-400 uppercase tracking-wide w-14 shrink-0">Output</span>
                        <span className="text-sm font-semibold text-foreground">Polyester-Spandex Blend</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide w-14 shrink-0 pt-0.5">Reason</span>
                        <div className="space-y-1">
                          {["Lightweight", "Sweat-wicking", "Stretchable"].map(r => (
                            <div key={r} className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" />
                              {r}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Loading skeleton */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-secondary/10 border border-violet-500/20 rounded-2xl overflow-hidden"
              >
                <div className="h-1 w-full bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-500 animate-pulse" />
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary/60 animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3 w-24 bg-secondary/60 rounded animate-pulse" />
                      <div className="h-2.5 w-48 bg-secondary/40 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-14 bg-secondary/40 rounded-xl animate-pulse" />
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="h-10 bg-secondary/30 rounded-xl animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
                    ))}
                  </div>
                  <div className="flex items-center gap-3 justify-center pt-2">
                    <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                    <span className="text-sm text-muted-foreground">AI agent is analysing fabric properties…</span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Result cards */}
            {results.map((result, i) => (
              <ResultCard key={result.id} result={result} index={i} />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
