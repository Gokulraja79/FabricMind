import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { recommendFabrics } from "@/lib/api"
import {
  Shirt, Leaf, Zap, Droplets, Shield, DollarSign,
  ThumbsUp, ThumbsDown, Sparkles, ChevronDown, Info,
  RefreshCcw, Loader2, Wind, Award, MapPin, Palette,
  Scissors, FlameKindling, CheckCircle2, ImageOff, Heart
} from "lucide-react"

const GARMENT_OPTIONS = [
  "T-shirts", "Jeans", "Dresses", "Shirts", "Blouses", "Trousers",
  "Jackets", "Hoodies", "Sportswear", "Leggings", "Suits",
  "Swimwear", "Underwear", "Baby wear", "Evening gowns", "Casual tops"
]

const SEASON_OPTIONS = ["All Season", "Summer", "Winter", "Spring", "Autumn"]
const LEVEL_OPTIONS = ["Any", "Low", "Medium", "High", "Very High"]
const BUDGET_OPTIONS = ["Low", "Medium", "High"]

const BADGE_COLORS: Record<string, string> = {
  "Very High": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "High": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "Medium": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "Low": "bg-rose-500/20 text-rose-400 border-rose-500/30",
}

const CATEGORY_COLORS: Record<string, string> = {
  "Natural": "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  "Synthetic": "bg-blue-500/10 text-blue-300 border-blue-500/20",
  "Semi-Synthetic": "bg-purple-500/10 text-purple-300 border-purple-500/20",
}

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
  if (FABRIC_IMAGES[name]) return FABRIC_IMAGES[name];
  // fuzzy match: check if any key is a substring of name
  for (const key of Object.keys(FABRIC_IMAGES)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return FABRIC_IMAGES[key];
  }
  return "/fabrics/cotton_jersey.png"; // fallback
}

function Badge({ value, className = "" }: { value: string; className?: string }) {
  const color = BADGE_COLORS[value] || "bg-secondary/50 text-muted-foreground border-border"
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${color} ${className}`}>
      {value}
    </span>
  )
}

function ScoreBar({ score, max = 20 }: { score: number; max?: number }) {
  const pct = Math.min((score / max) * 100, 100)
  const color = pct >= 70 ? "from-emerald-500 to-teal-400" : pct >= 40 ? "from-amber-500 to-yellow-400" : "from-rose-500 to-pink-400"
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">{Math.round(pct)}%</span>
    </div>
  )
}

function SelectBox({ label, icon: Icon, options, value, onChange }: {
  label: string; icon: any; options: string[]; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium uppercase tracking-wider">
        <Icon className="w-3.5 h-3.5" /> {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full appearance-none bg-secondary/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 pr-8 cursor-pointer transition-all"
        >
          <option value="">Any</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  )
}

function FabricCard({ fabric, index }: { fabric: any; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const [imgErr, setImgErr] = useState(false)
  const catColor = CATEGORY_COLORS[fabric.category] || "bg-secondary/50 text-muted-foreground border-border"
  const imgSrc = getFabricImage(fabric.fabric_name)

  const attrs = [
    { icon: Zap, label: "Stretchability", value: fabric.stretch },
    { icon: Wind, label: "Breathability", value: fabric.breathability },
    { icon: Droplets, label: "Moisture Absorption", value: fabric.moisture_wicking },
    { icon: Shield, label: "Durability", value: fabric.durability },
  ]

  const accentGradient =
    index === 0 ? "from-amber-400 via-orange-400 to-pink-400" :
    index === 1 ? "from-blue-400 via-violet-400 to-purple-400" :
    index === 2 ? "from-emerald-400 via-teal-400 to-cyan-400" :
    index === 3 ? "from-pink-400 via-rose-400 to-red-400" :
    "from-indigo-400 via-violet-400 to-purple-400"

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4, ease: "easeOut" }}
      className="group relative bg-secondary/20 border border-border rounded-2xl overflow-hidden hover:border-primary/30 transition-all duration-300 hover:shadow-xl hover:shadow-primary/10"
    >
      {/* Fabric Image Banner */}
      <div className="relative w-full h-40 overflow-hidden bg-secondary/40">
        {!imgErr ? (
          <img
            src={imgSrc}
            alt={fabric.fabric_name}
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageOff className="w-8 h-8 text-muted-foreground/30" />
          </div>
        )}
        {/* Gradient overlay at bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
        {/* Top accent line */}
        <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${accentGradient}`} />
        {/* Best Match badge overlaid on image */}
        {index === 0 && (
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-black/60 backdrop-blur-sm border border-amber-400/40 rounded-full px-2.5 py-1">
              <Sparkles className="w-3 h-3" /> Best Match
            </span>
          </div>
        )}
        {/* Price badge overlaid on image */}
        <div className="absolute top-3 right-3">
          <span className="text-sm font-bold text-white bg-black/60 backdrop-blur-sm border border-white/20 rounded-full px-2.5 py-1">
            ₹{fabric.price_range}/m
          </span>
        </div>
        {/* Category badge at bottom of image */}
        <div className="absolute bottom-2 left-3">
          <span className={`text-xs font-medium border rounded-full px-2 py-0.5 backdrop-blur-sm ${catColor}`}>
            {fabric.category}
          </span>
        </div>
      </div>

      <div className="p-5">
        {/* Header — name + fiber */}
        <div className="mb-3">
          <h3 className="text-base font-bold text-foreground leading-tight">{fabric.fabric_name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{fabric.fiber_composition}</p>
        </div>

        {/* Match Score */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted-foreground">Match Score</span>
            <span className="text-xs font-semibold text-foreground">{fabric.match_score} pts</span>
          </div>
          <ScoreBar score={fabric.match_score} />
        </div>

        {/* Match Reasons */}
        {fabric.match_reasons?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {fabric.match_reasons.map((r: string) => (
              <span key={r} className="flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/20 rounded-full px-2 py-0.5">
                <CheckCircle2 className="w-3 h-3" /> {r}
              </span>
            ))}
          </div>
        )}

        {/* Attribute Grid */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {attrs.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-2 bg-secondary/40 rounded-lg px-2.5 py-1.5">
              <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground truncate">{label}</div>
                <Badge value={value} />
              </div>
            </div>
          ))}
        </div>

        {/* Quick info row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
          <span className="flex items-center gap-1"><Scissors className="w-3 h-3" /> {fabric.weight_gsm} GSM</span>
          <span className="flex items-center gap-1 truncate"><MapPin className="w-3 h-3" /> {fabric.country_of_origin?.split(" ")[0]}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 mt-4">
          <div className="flex gap-2">
            <button
              onClick={() => setExpanded(e => !e)}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary/30 hover:bg-secondary/60 rounded-lg px-3 py-2 transition-all border border-transparent"
            >
              <Info className="w-3.5 h-3.5" />
              {expanded ? "Hide" : "Details"}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
            <button
              onClick={() => window.location.href = `/fabric-care?fabric=${encodeURIComponent(fabric.fabric_name)}`}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg px-3 py-2 transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Care Guide
            </button>
          </div>
          
          <button
            onClick={() => window.location.href = `/manufacturer-agent?fabric=${encodeURIComponent(fabric.fabric_name)}`}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg px-3 py-2 transition-all shadow-md shadow-indigo-500/20"
          >
            <MapPin className="w-3.5 h-3.5" />
            Find Manufacturers
          </button>
        </div>

        {/* Expanded Details */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-3 border-t border-border mt-3">
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Shirt className="w-3.5 h-3.5" /> Recommended Use
                  </div>
                  <p className="text-xs text-foreground/80">{fabric.recommended_use}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" /> Advantages
                  </div>
                  <p className="text-xs text-foreground/80">{fabric.advantages}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                    <ThumbsDown className="w-3.5 h-3.5 text-rose-400" /> Disadvantages
                  </div>
                  <p className="text-xs text-foreground/80">{fabric.disadvantages}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                    <FlameKindling className="w-3.5 h-3.5" /> Care Instructions
                  </div>
                  <p className="text-xs text-foreground/80">{fabric.care_instructions}</p>
                </div>
                {fabric.certifications && (
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-400" /> Certifications
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {fabric.certifications.split(" ").map((c: string) => (
                        <span key={c} className="text-xs bg-amber-400/10 text-amber-400 border border-amber-400/20 rounded px-1.5 py-0.5">{c}</span>
                      ))}
                    </div>
                  </div>
                )}
                {fabric.colors && (
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Palette className="w-3.5 h-3.5" /> Common Colors
                    </div>
                    <p className="text-xs text-foreground/80">{fabric.colors}</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// Quick example presets
const QUICK_EXAMPLES = [
  {
    label: "Sports T-shirt",
    icon: Zap,
    gradient: "from-orange-500 to-red-500",
    preset: {
      garmentType: "Sportswear",
      season: "All Season",
      stretch: "High",
      breathability: "High",
      durability: "High",
      moistureAbsorption: "High",
      comfort: "High",
      budget: "Medium",
    }
  },
  {
    label: "Evening Gown",
    icon: Sparkles,
    gradient: "from-violet-500 to-pink-500",
    preset: {
      garmentType: "Evening gowns",
      season: "Summer",
      stretch: "Low",
      breathability: "Medium",
      durability: "Low",
      moistureAbsorption: "Low",
      comfort: "High",
      budget: "High",
    }
  },
  {
    label: "Winter Jacket",
    icon: Shield,
    gradient: "from-blue-500 to-cyan-500",
    preset: {
      garmentType: "Jackets",
      season: "Winter",
      stretch: "Low",
      breathability: "Medium",
      durability: "High",
      moistureAbsorption: "Medium",
      comfort: "High",
      budget: "Medium",
    }
  },
  {
    label: "Baby Wear",
    icon: Heart,
    gradient: "from-emerald-500 to-teal-500",
    preset: {
      garmentType: "Baby wear",
      season: "All Season",
      stretch: "High",
      breathability: "High",
      durability: "Medium",
      moistureAbsorption: "High",
      comfort: "Very High",
      budget: "Low",
    }
  },
]

export default function FabricRecommendation() {
  const [garmentType, setGarmentType] = useState("")
  const [season, setSeason] = useState("")
  const [useCase, setUseCase] = useState("")
  const [stretch, setStretch] = useState("")
  const [breathability, setBreathability] = useState("")
  const [durability, setDurability] = useState("")
  const [moistureAbsorption, setMoistureAbsorption] = useState("")
  const [comfort, setComfort] = useState("")
  const [budget, setBudget] = useState("")
  const [ecoFriendly, setEcoFriendly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [error, setError] = useState("")

  const applyPreset = (preset: typeof QUICK_EXAMPLES[0]["preset"]) => {
    setGarmentType(preset.garmentType)
    setSeason(preset.season)
    setStretch(preset.stretch)
    setBreathability(preset.breathability)
    setDurability(preset.durability)
    setMoistureAbsorption(preset.moistureAbsorption)
    setComfort(preset.comfort)
    setBudget(preset.budget)
  }

  const handleRecommend = async () => {
    setLoading(true)
    setError("")
    setHasSearched(true)
    try {
      const res = await recommendFabrics({
        garment_type: garmentType,
        season,
        use_case: useCase,
        stretch,
        breathability,
        durability,
        moisture_absorption: moistureAbsorption,
        comfort,
        budget,
        eco_friendly: ecoFriendly
      })
      setResults(res.recommendations || [])
    } catch (err: any) {
      setError(err.message || "Failed to get recommendations")
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setGarmentType(""); setSeason(""); setUseCase(""); setStretch("")
    setBreathability(""); setDurability(""); setMoistureAbsorption("")
    setComfort(""); setBudget(""); setEcoFriendly(false)
    setResults([]); setHasSearched(false); setError("")
  }

  return (
    <div className="flex h-full overflow-hidden bg-background">
      {/* Left Panel: Filters */}
      <aside className="w-72 shrink-0 border-r border-border bg-secondary/5 flex flex-col overflow-y-auto">
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center">
              <Shirt className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Fabric Advisor</h1>
              <p className="text-xs text-muted-foreground">AI Recommendations</p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4 flex-1">
          {/* Quick Examples */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Quick Examples
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_EXAMPLES.map(({ label, icon: Icon, gradient, preset }) => (
                <button
                  key={label}
                  onClick={() => applyPreset(preset)}
                  className="group flex flex-col items-center gap-1.5 bg-secondary/30 hover:bg-secondary/60 border border-border hover:border-primary/30 rounded-xl px-2 py-3 transition-all duration-200 text-center"
                >
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
                    <Icon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-xs text-muted-foreground group-hover:text-foreground font-medium leading-tight transition-colors">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-1">
            <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
              Or configure filters manually:
            </p>
          </div>

          <SelectBox label="Garment Type" icon={Shirt} options={GARMENT_OPTIONS} value={garmentType} onChange={setGarmentType} />
          <SelectBox label="Season" icon={Wind} options={SEASON_OPTIONS} value={season} onChange={setSeason} />
          <SelectBox label="Stretchability" icon={Zap} options={LEVEL_OPTIONS} value={stretch} onChange={setStretch} />
          <SelectBox label="Breathability" icon={Wind} options={LEVEL_OPTIONS} value={breathability} onChange={setBreathability} />
          <SelectBox label="Moisture Absorption" icon={Droplets} options={LEVEL_OPTIONS} value={moistureAbsorption} onChange={setMoistureAbsorption} />
          <SelectBox label="Comfort" icon={Heart} options={LEVEL_OPTIONS} value={comfort} onChange={setComfort} />
          <SelectBox label="Durability" icon={Shield} options={LEVEL_OPTIONS} value={durability} onChange={setDurability} />
          <SelectBox label="Budget" icon={DollarSign} options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />

          {/* Eco-Friendly Toggle */}
          <div className="flex items-center justify-between bg-secondary/40 rounded-lg px-3 py-2.5">
            <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer flex-1" htmlFor="eco-toggle">
              <Leaf className="w-4 h-4 text-emerald-400" />
              Eco-Friendly Only
            </label>
            <button
              id="eco-toggle"
              role="switch"
              aria-checked={ecoFriendly}
              onClick={() => setEcoFriendly(e => !e)}
              className={`relative w-10 h-5 rounded-full transition-colors duration-300 ${ecoFriendly ? "bg-emerald-500" : "bg-secondary"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-300 ${ecoFriendly ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>

          {/* Buttons */}
          <div className="flex flex-col gap-2 mt-2">
            <button
              id="recommend-btn"
              onClick={handleRecommend}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl px-4 py-3 text-sm font-semibold shadow-lg shadow-violet-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? "Analysing..." : "Get Recommendations"}
            </button>
            {hasSearched && (
              <button
                onClick={handleReset}
                className="w-full flex items-center justify-center gap-2 bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground rounded-xl px-4 py-2.5 text-sm transition-all"
              >
                <RefreshCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Panel: Results */}
      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {/* Initial empty state */}
          {!hasSearched && !loading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full text-center p-12"
            >
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center mb-6">
                <Shirt className="w-10 h-10 text-violet-400" />
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-3">Fabric Recommendation Engine</h2>
              <p className="text-muted-foreground max-w-md leading-relaxed mb-6">
                Select your requirements or use a Quick Example preset. Our AI matches 30+ premium fabrics 
                against <strong className="text-foreground">7 key factors</strong>: garment type, season, cost, 
                comfort, durability, stretchability &amp; moisture absorption.
              </p>
              <div className="grid grid-cols-3 gap-4 max-w-lg">
                {[
                  { icon: Shirt, label: "30+ Fabrics", desc: "Cotton, Silk, Wool & more" },
                  { icon: Droplets, label: "7 Factors", desc: "Comfort, Moisture & more" },
                  { icon: Sparkles, label: "Quick Examples", desc: "Sports, Gown, Jacket..." },
                ].map(({ icon: Icon, label, desc }) => (
                  <div key={label} className="bg-secondary/20 border border-border rounded-xl p-4 text-center">
                    <Icon className="w-6 h-6 text-violet-400 mx-auto mb-2" />
                    <div className="text-sm font-semibold text-foreground">{label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Loading state */}
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full gap-4"
            >
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-2 border-violet-500/20 animate-ping" />
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/30 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
                </div>
              </div>
              <p className="text-muted-foreground text-sm">Analysing fabric database...</p>
            </motion.div>
          )}

          {/* Error state */}
          {error && !loading && (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center h-full">
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-8 text-center max-w-md">
                <p className="text-rose-400 font-semibold mb-2">Something went wrong</p>
                <p className="text-muted-foreground text-sm">{error}</p>
              </div>
            </motion.div>
          )}

          {/* Results */}
          {!loading && hasSearched && !error && results.length === 0 && (
            <motion.div key="no-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-full gap-3">
              <Shirt className="w-12 h-12 text-muted-foreground/40" />
              <p className="text-muted-foreground">No fabrics matched your criteria. Try relaxing some filters.</p>
            </motion.div>
          )}

          {!loading && results.length > 0 && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6">
              {/* Results header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-violet-400" />
                    {results.length} Fabric{results.length !== 1 ? "s" : ""} Recommended
                  </h2>
                  <p className="text-sm text-muted-foreground mt-0.5">Sorted by best match score</p>
                </div>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-lg px-3 py-2 transition-all"
                >
                  <RefreshCcw className="w-3.5 h-3.5" /> New Search
                </button>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {results.map((fabric, i) => (
                  <FabricCard key={fabric.fabric_name} fabric={fabric} index={i} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
