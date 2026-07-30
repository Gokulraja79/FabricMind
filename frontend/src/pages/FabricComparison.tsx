import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { fabricCompare } from "@/lib/api"
import {
  GitCompare, Zap, Droplets, Shield, DollarSign, Wind,
  Sparkles, Loader2, RefreshCcw, ChevronDown, Leaf,
  Trophy, ArrowRight, CheckCircle2, XCircle, Minus,
  Copy, Check, ChevronRight, BarChart3
} from "lucide-react"

// ─── Types ─────────────────────────────────────────────────────────────────────
interface ComparisonRow {
  attribute: string
  fabric_a: string
  fabric_b: string
  winner: string
}

interface ComparisonResult {
  id: string
  fabric_a: string
  fabric_b: string
  comparison_table: ComparisonRow[]
  overall_winner: string
  recommendation: string[]
  best_for: Record<string, string>
  raw_answer: string
  confidence_score: number
  fabric_a_meta: Record<string, string>
  fabric_b_meta: Record<string, string>
  timestamp: Date
}

// ─── Constants ─────────────────────────────────────────────────────────────────
const FABRICS = [
  "Cotton", "Polyester", "Silk", "Wool", "Linen", "Nylon", "Spandex", "Rayon",
  "Denim", "Fleece", "Bamboo", "Hemp", "Tencel", "Modal", "Canvas", "Velvet",
  "Cashmere", "Corduroy", "Faux Leather", "Acrylic", "Tweed", "Organza",
  "Terry Cloth", "Mesh", "Cotton Jersey", "Wool Flannel", "Polar Fleece",
]

const QUICK_COMPARISONS = [
  { a: "Cotton", b: "Polyester", emoji: "🆚", use_case: "Everyday T-shirts", desc: "Classic rivalry" },
  { a: "Silk", b: "Satin", emoji: "✨", use_case: "Evening gowns", desc: "Luxury fabrics" },
  { a: "Wool", b: "Fleece", emoji: "🧤", use_case: "Winter jackets", desc: "Winter warmth" },
  { a: "Linen", b: "Cotton", emoji: "☀️", use_case: "Summer clothing", desc: "Summer comfort" },
  { a: "Bamboo", b: "Modal", emoji: "🌿", use_case: "Sustainable fashion", desc: "Eco-friendly" },
  { a: "Nylon", b: "Polyester", emoji: "💪", use_case: "Sportswear", desc: "Performance" },
]

const ATTRIBUTE_ICONS: Record<string, React.ElementType> = {
  "Cost": DollarSign,
  "Weight (GSM)": BarChart3,
  "Breathability": Wind,
  "Shrinkage": RefreshCcw,
  "Durability": Shield,
  "Moisture Management": Droplets,
  "Sustainability": Leaf,
  "Stretch": Zap,
  "Softness": Sparkles,
  "Wrinkle Resistance": CheckCircle2,
}

const WINNER_COLORS = {
  a: "text-violet-400",
  b: "text-blue-400",
  tie: "text-amber-400",
}

// ─── Fabric Selector ─────────────────────────────────────────────────────────────
function FabricSelector({ label, value, onChange, color }: {
  label: string; value: string; onChange: (v: string) => void; color: "violet" | "blue"
}) {
  const accentClass = color === "violet"
    ? "border-violet-500/50 focus:border-violet-400 bg-gradient-to-br from-violet-500/10 to-indigo-500/10"
    : "border-blue-500/50 focus:border-blue-400 bg-gradient-to-br from-blue-500/10 to-cyan-500/10"
  const badgeClass = color === "violet"
    ? "bg-violet-500/20 text-violet-300 border-violet-500/30"
    : "bg-blue-500/20 text-blue-300 border-blue-500/30"

  return (
    <div className="flex flex-col gap-2 flex-1">
      <div className={`text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border w-fit ${badgeClass}`}>
        {label}
      </div>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className={`w-full appearance-none border rounded-2xl px-4 py-3 text-base font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-offset-0 pr-10 cursor-pointer transition-all ${accentClass}`}
        >
          <option value="">Select fabric...</option>
          {FABRICS.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  )
}

// ─── Comparison Table ─────────────────────────────────────────────────────────────
function ComparisonTable({ result }: { result: ComparisonResult }) {
  const getWinnerDisplay = (row: ComparisonRow) => {
    const winner = row.winner.toLowerCase()
    if (!winner || winner === "–" || winner === "n/a" || winner === "tie" || winner === "both") {
      return { label: "Tie", cls: "text-amber-400 bg-amber-500/10 border-amber-500/20" }
    }
    if (winner.includes(result.fabric_a.toLowerCase()) || winner.toLowerCase() === "fabric a" || winner.toLowerCase() === "a") {
      return { label: result.fabric_a, cls: "text-violet-400 bg-violet-500/10 border-violet-500/20" }
    }
    if (winner.includes(result.fabric_b.toLowerCase()) || winner.toLowerCase() === "fabric b" || winner.toLowerCase() === "b") {
      return { label: result.fabric_b, cls: "text-blue-400 bg-blue-500/10 border-blue-500/20" }
    }
    return { label: row.winner, cls: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" }
  }

  const rows = result.comparison_table.length > 0
    ? result.comparison_table
    : []

  if (rows.length === 0) return null

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60">
      {/* Table header */}
      <div className="grid grid-cols-[2fr_2fr_2fr_1.5fr] bg-secondary/40 border-b border-border/60">
        <div className="px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Attribute</div>
        <div className="px-4 py-3 text-xs font-bold text-violet-400 uppercase tracking-wider border-l border-border/40">{result.fabric_a}</div>
        <div className="px-4 py-3 text-xs font-bold text-blue-400 uppercase tracking-wider border-l border-border/40">{result.fabric_b}</div>
        <div className="px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider border-l border-border/40">Winner</div>
      </div>
      {/* Rows */}
      {rows.map((row, i) => {
        const Icon = ATTRIBUTE_ICONS[row.attribute] || BarChart3
        const winner = getWinnerDisplay(row)
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3 }}
            className={`grid grid-cols-[2fr_2fr_2fr_1.5fr] border-b border-border/30 last:border-0 ${i % 2 === 0 ? "bg-secondary/5" : "bg-transparent"}`}
          >
            <div className="px-4 py-3 flex items-center gap-2">
              <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="text-sm font-medium text-foreground">{row.attribute}</span>
            </div>
            <div className="px-4 py-3 text-sm text-foreground/80 border-l border-border/20">{row.fabric_a}</div>
            <div className="px-4 py-3 text-sm text-foreground/80 border-l border-border/20">{row.fabric_b}</div>
            <div className="px-4 py-3 border-l border-border/20">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${winner.cls}`}>{winner.label}</span>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

// ─── Result Display ───────────────────────────────────────────────────────────────
function ResultDisplay({ result }: { result: ComparisonResult }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(result.raw_answer.replace(/\*\*\[.*?\]\*\*\n\n/, ""))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/30 flex items-center justify-center">
            <GitCompare className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">{result.fabric_a} vs {result.fabric_b}</h3>
            <p className="text-xs text-muted-foreground">{result.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
          </div>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-lg px-3 py-1.5 transition-all"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {/* Fabric meta badges */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { name: result.fabric_a, meta: result.fabric_a_meta, color: "violet" as const },
          { name: result.fabric_b, meta: result.fabric_b_meta, color: "blue" as const },
        ].map(({ name, meta, color }) => {
          const cls = color === "violet"
            ? "border-violet-500/30 bg-violet-500/5"
            : "border-blue-500/30 bg-blue-500/5"
          const badge = color === "violet"
            ? "text-violet-300 bg-violet-500/10 border-violet-500/20"
            : "text-blue-300 bg-blue-500/10 border-blue-500/20"
          
          // inline image helper logic for comparison page
          const FABRIC_IMAGES: Record<string, string> = {
            "Cotton": "/fabrics/cotton_jersey.png",
            "Polyester": "/fabrics/mesh.png",
            "Silk": "/fabrics/silk_satin.png",
            "Wool": "/fabrics/wool_flannel.png",
            "Linen": "/fabrics/linen.png",
            "Nylon": "/fabrics/mesh.png",
            "Spandex": "/fabrics/spandex.png",
            "Rayon": "/fabrics/silk_satin.png",
            "Denim": "/fabrics/denim.png",
            "Fleece": "/fabrics/fleece.png",
            "Bamboo": "/fabrics/bamboo_jersey.png",
            "Hemp": "/fabrics/linen.png",
            "Tencel": "/fabrics/silk_satin.png",
            "Modal": "/fabrics/bamboo_jersey.png",
            "Canvas": "/fabrics/canvas.png",
            "Velvet": "/fabrics/velvet.png",
            "Cashmere": "/fabrics/wool_flannel.png",
            "Corduroy": "/fabrics/corduroy.png",
            "Tweed": "/fabrics/tweed.png",
          };
          const getImg = (fname: string) => {
            if (FABRIC_IMAGES[fname]) return FABRIC_IMAGES[fname];
            for (const key of Object.keys(FABRIC_IMAGES)) {
              if (fname.toLowerCase().includes(key.toLowerCase())) return FABRIC_IMAGES[key];
            }
            return "/fabrics/cotton_jersey.png";
          }

          return (
            <div key={name} className={`rounded-xl border p-4 flex gap-4 items-center ${cls}`}>
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-border/50 shrink-0 bg-secondary/40 shadow-inner">
                <img
                  src={getImg(name)}
                  alt={name}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                  onError={(e) => { (e.target as HTMLImageElement).src = "/fabrics/cotton_jersey.png" }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-xs font-bold px-2 py-0.5 rounded-full border w-fit mb-1.5 ${badge}`}>{name}</div>
                {Object.keys(meta).length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    {Object.entries(meta).slice(0, 4).map(([k, v]) => v ? (
                      <div key={k} className="flex flex-col truncate">
                        <span className="text-[10px] text-muted-foreground capitalize leading-tight">{k}</span>
                        <span className="text-[11px] font-semibold text-foreground/90 truncate leading-tight">{v}</span>
                      </div>
                    ) : null)}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">General knowledge used</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Overall Winner Banner */}
      {result.overall_winner && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="flex items-center gap-4 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-orange-500/10 border border-amber-500/30 rounded-2xl px-5 py-4"
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/30">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-xs font-semibold text-amber-400/80 uppercase tracking-wider mb-0.5">Overall Winner</div>
            <div className="text-xl font-bold text-foreground">{result.overall_winner}</div>
          </div>
        </motion.div>
      )}

      {/* Comparison Table */}
      {result.comparison_table.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <BarChart3 className="w-3 h-3" /> Attribute Comparison
          </h4>
          <ComparisonTable result={result} />
        </div>
      )}

      {/* Recommendations */}
      {result.recommendation.length > 0 && (
        <div className="bg-secondary/10 border border-border/60 rounded-2xl p-5">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <ChevronRight className="w-3 h-3" /> Recommendations
          </h4>
          <div className="space-y-2.5">
            {result.recommendation.map((rec, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.3 }}
                className="flex items-start gap-2.5"
              >
                <div className="w-5 h-5 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-violet-400">{i + 1}</span>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed">{rec}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Best For */}
      {Object.values(result.best_for).some(v => v) && (
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(result.best_for).map(([fabric, uses]) => {
            if (!uses) return null
            const isA = fabric === result.fabric_a
            const cls = isA ? "border-violet-500/30 bg-violet-500/5" : "border-blue-500/30 bg-blue-500/5"
            const badge = isA ? "text-violet-300 bg-violet-500/10 border-violet-500/20" : "text-blue-300 bg-blue-500/10 border-blue-500/20"
            return (
              <div key={fabric} className={`rounded-xl border p-4 ${cls}`}>
                <div className={`text-xs font-bold px-2 py-0.5 rounded-full border w-fit mb-2 ${badge}`}>
                  Best for: {fabric}
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed">{uses}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Fallback raw answer */}
      {result.comparison_table.length === 0 && result.raw_answer && (
        <div className="bg-secondary/10 border border-border/40 rounded-2xl p-5">
          <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
            {result.raw_answer.replace(/\*\*\[.*?\]\*\*\n\n/, "")}
          </p>
        </div>
      )}
    </motion.div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────────
export default function FabricComparison() {
  const [fabricA, setFabricA] = useState("")
  const [fabricB, setFabricB] = useState("")
  const [useCase, setUseCase] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [results, setResults] = useState<ComparisonResult[]>([])

  const applyPreset = (preset: typeof QUICK_COMPARISONS[0]) => {
    setFabricA(preset.a)
    setFabricB(preset.b)
    setUseCase(preset.use_case)
  }

  const handleCompare = async () => {
    if (!fabricA || !fabricB) return
    setLoading(true)
    setError("")
    try {
      const res = await fabricCompare({ fabric_a: fabricA, fabric_b: fabricB, use_case: useCase })
      setResults(prev => [{
        id: Date.now().toString(),
        ...res,
        timestamp: new Date(),
      }, ...prev])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to compare fabrics")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFabricA(""); setFabricB(""); setUseCase(""); setError("")
  }

  const canCompare = fabricA && fabricB && fabricA !== fabricB

  return (
    <div className="flex h-full overflow-hidden bg-background">

      {/* ── Left Panel ─────────────────────────────────────────────────────── */}
      <aside className="w-80 shrink-0 border-r border-border bg-secondary/5 flex flex-col overflow-y-auto">

        {/* Header */}
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <GitCompare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Fabric Compare</h1>
              <p className="text-xs text-muted-foreground">Side-by-Side AI Analysis</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Select two fabrics to compare across 7 key attributes. Our AI analyses your dataset and gives a clear winner.
          </p>
        </div>

        {/* Fabric selectors + compare button */}
        <div className="p-4 border-b border-border space-y-4">
          <FabricSelector label="Fabric A" value={fabricA} onChange={setFabricA} color="violet" />

          <div className="flex items-center justify-center">
            <div className="h-px flex-1 bg-border/60" />
            <div className="mx-3 w-8 h-8 rounded-full bg-secondary/50 border border-border flex items-center justify-center">
              <GitCompare className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="h-px flex-1 bg-border/60" />
          </div>

          <FabricSelector label="Fabric B" value={fabricB} onChange={setFabricB} color="blue" />

          {/* Use case */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Use Case (optional)</label>
            <input
              value={useCase}
              onChange={e => setUseCase(e.target.value)}
              placeholder="e.g. Summer shirts, Sportswear..."
              className="bg-secondary/40 border border-border/60 rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet-500/60 transition-all"
            />
          </div>

          <button
            id="compare-fabrics-btn"
            onClick={handleCompare}
            disabled={!canCompare || loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-all shadow-lg shadow-violet-500/20"
          >
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Comparing...</>
              : <><GitCompare className="w-4 h-4" /> Compare Fabrics</>
            }
          </button>

          {fabricA && fabricB && fabricA === fabricB && (
            <p className="text-xs text-amber-400 text-center">Please select two different fabrics</p>
          )}

          <button onClick={handleReset} className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground py-1.5 transition-colors">
            <RefreshCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        {/* Quick comparisons */}
        <div className="p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-violet-400" /> Quick Comparisons
          </p>
          <div className="space-y-2">
            {QUICK_COMPARISONS.map(preset => (
              <button
                key={`${preset.a}-${preset.b}`}
                onClick={() => applyPreset(preset)}
                className="group w-full flex items-center gap-3 bg-secondary/20 hover:bg-secondary/50 border border-border hover:border-violet-500/30 rounded-xl px-3 py-2.5 transition-all"
              >
                <span className="text-xl shrink-0">{preset.emoji}</span>
                <div className="text-left flex-1 min-w-0">
                  <div className="text-xs font-semibold text-foreground group-hover:text-violet-300 transition-colors truncate">
                    {preset.a} vs {preset.b}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{preset.desc} · {preset.use_case}</div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-violet-400 transition-colors shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Comparison dimensions */}
        <div className="mt-auto p-4 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Compares</p>
          <div className="grid grid-cols-2 gap-1.5">
            {["Cost", "Weight", "Breathability", "Shrinkage", "Durability", "Moisture", "Sustainability", "Stretch", "Softness", "Wrinkle Resist."].map(attr => (
              <div key={attr} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400/60 shrink-0" />
                {attr}
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* ── Right Panel ─────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-sm text-rose-400"
                >
                  ⚠️ {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Loading skeleton */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-secondary/10 border border-violet-500/20 rounded-2xl overflow-hidden"
              >
                <div className="h-1 w-full bg-gradient-to-r from-violet-500 via-blue-500 to-indigo-500 animate-pulse" />
                <div className="p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary/60 animate-pulse" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-40 bg-secondary/60 rounded animate-pulse" />
                      <div className="h-3 w-28 bg-secondary/40 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-24 bg-secondary/30 rounded-xl animate-pulse" />
                    <div className="h-24 bg-secondary/30 rounded-xl animate-pulse" />
                  </div>
                  {[1,2,3,4,5,6,7].map(i => (
                    <div key={i} className="grid grid-cols-4 gap-2">
                      <div className="h-9 bg-secondary/30 rounded animate-pulse" />
                      <div className="h-9 bg-secondary/20 rounded animate-pulse" />
                      <div className="h-9 bg-secondary/20 rounded animate-pulse" />
                      <div className="h-9 bg-secondary/30 rounded animate-pulse" />
                    </div>
                  ))}
                  <div className="flex items-center gap-3 justify-center pt-2">
                    <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                    <span className="text-sm text-muted-foreground">
                      AI agent is comparing {fabricA} and {fabricB}…
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Empty state */}
            {results.length === 0 && !loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center min-h-[500px] text-center py-16"
              >
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-500/20 via-blue-500/10 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center">
                    <GitCompare className="w-12 h-12 text-violet-400" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 flex items-center justify-center shadow-lg">
                    <Trophy className="w-4 h-4 text-white" />
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-foreground mb-3">Fabric Comparison Agent</h2>
                <p className="text-muted-foreground max-w-md leading-relaxed mb-8 text-sm">
                  Select two fabrics from the panel and click Compare. The AI agent analyses both fabrics across
                  <strong className="text-foreground"> 7 key attributes</strong> from our dataset and declares a winner.
                </p>

                {/* Demo example */}
                <div className="bg-secondary/20 border border-border rounded-2xl p-6 max-w-lg text-left w-full">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Example: Cotton vs Polyester</p>
                  <div className="overflow-hidden rounded-xl border border-border/60">
                    <div className="grid grid-cols-4 bg-secondary/40 border-b border-border/60 text-xs font-bold uppercase tracking-wider py-2">
                      <div className="px-3 text-muted-foreground">Attribute</div>
                      <div className="px-3 text-violet-400">Cotton</div>
                      <div className="px-3 text-blue-400">Polyester</div>
                      <div className="px-3 text-muted-foreground">Winner</div>
                    </div>
                    {[
                      ["Cost", "₹250–680/m", "₹170–425/m", "Polyester"],
                      ["Breathability", "High", "Low", "Cotton"],
                      ["Durability", "Medium", "High", "Polyester"],
                      ["Sustainability", "Moderate", "Low", "Cotton"],
                      ["Moisture", "Absorbent", "Wicking", "Depends"],
                    ].map(([attr, a, b, w]) => (
                      <div key={attr} className="grid grid-cols-4 border-b border-border/20 last:border-0 text-xs py-2">
                        <div className="px-3 text-muted-foreground font-medium">{attr}</div>
                        <div className="px-3 text-foreground/80">{a}</div>
                        <div className="px-3 text-foreground/80">{b}</div>
                        <div className="px-3 text-amber-400 font-medium">{w}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Result cards */}
            {results.map(result => (
              <div key={result.id} className="bg-secondary/5 border border-border/60 rounded-2xl overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-violet-500 via-blue-500 to-indigo-500" />
                <div className="p-6">
                  <ResultDisplay result={result} />
                </div>
              </div>
            ))}

          </div>
        </div>
      </main>
    </div>
  )
}
