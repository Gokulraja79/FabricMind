import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { fetchCostFactors, calculateCostEstimate } from "@/lib/api"
import {
  DollarSign, Calculator, RefreshCcw, Loader2, ArrowRight,
  TrendingUp, BarChart3, Scale, Layers, HelpCircle, AlertCircle,
  Truck, Package, Scissors, Printer, Droplet, Sparkles, Receipt,
  ImageOff
} from "lucide-react"

// Fabric image map — keys match fabric_name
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


export default function CostEstimation() {
  // Option fields populated from API
  const [fabrics, setFabrics] = useState<any[]>([])
  const [dyeingOpts, setDyeingOpts] = useState<any[]>([])
  const [printingOpts, setPrintingOpts] = useState<any[]>([])
  const [stitchingOpts, setStitchingOpts] = useState<any[]>([])
  const [packingOpts, setPackingOpts] = useState<any[]>([])
  const [transportOpts, setTransportOpts] = useState<any[]>([])

  // User selections
  const [fabricType, setFabricType] = useState("Cotton Jersey")
  const [fabricMeters, setFabricMeters] = useState(1.5)
  const [dyeingType, setDyeingType] = useState("Reactive Dyeing (Natural)")
  const [printingType, setPrintingType] = useState("No Printing")
  const [stitchingType, setStitchingType] = useState("Basic (T-shirts/Underwear)")
  const [packingType, setPackingType] = useState("Basic Polybag")
  const [transportType, setTransportType] = useState("Local (Tirupur domestic)")
  const [quantity, setQuantity] = useState(1000)

  // Custom manual overrides
  const [isManual, setIsManual] = useState(false)
  const [customFabricCost, setCustomFabricCost] = useState<number>(350.0)
  const [customDyeingCost, setCustomDyeingCost] = useState<number>(50.0)
  const [customPrintingCost, setCustomPrintingCost] = useState<number>(30.0)
  const [customStitchingCost, setCustomStitchingCost] = useState<number>(80.0)
  const [customPackingCost, setCustomPackingCost] = useState<number>(15.0)
  const [customTransportCost, setCustomTransportCost] = useState<number>(10.0)

  // Output
  const [estimate, setEstimate] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [factorsLoading, setFactorsLoading] = useState(true)
  const [error, setError] = useState("")

  // Load options on mount
  useEffect(() => {
    async function loadFactors() {
      try {
        const data = await fetchCostFactors()
        setFabrics(data.fabrics || [])
        setDyeingOpts(data.dyeing || [])
        setPrintingOpts(data.printing || [])
        setStitchingOpts(data.stitching || [])
        setPackingOpts(data.packing || [])
        setTransportOpts(data.transportation || [])
        
        // Pick initial defaults from data
        if (data.fabrics?.length) setFabricType(data.fabrics[0].fabric_type)
        if (data.dyeing?.length) setDyeingType(data.dyeing[0].fabric_type)
        if (data.printing?.length) setPrintingType(data.printing[0].fabric_type)
        if (data.stitching?.length) setStitchingType(data.stitching[0].fabric_type)
        if (data.packing?.length) setPackingType(data.packing[0].fabric_type)
        if (data.transportation?.length) setTransportType(data.transportation[0].fabric_type)
      } catch (err: any) {
        setError("Failed to load cost factor parameters.")
      } finally {
        setFactorsLoading(false)
      }
    }
    loadFactors()
  }, [])

  const handleEstimate = async () => {
    setLoading(true)
    setError("")
    try {
      if (isManual) {
        // Manually calculate on the frontend to avoid complex backend route changes
        const subtotal = customFabricCost + customDyeingCost + customPrintingCost + customStitchingCost + customPackingCost + customTransportCost
        const total = subtotal * quantity
        setEstimate({
          breakdown: {
            fabric: { name: "Custom Manual", unit_cost: customFabricCost, quantity: 1, total: customFabricCost },
            dyeing: { name: "Custom Manual", total: customDyeingCost },
            printing: { name: "Custom Manual", total: customPrintingCost },
            stitching: { name: "Custom Manual", total: customStitchingCost },
            packing: { name: "Custom Manual", total: customPackingCost },
            transportation: { name: "Custom Manual", total: customTransportCost }
          },
          unit_cost: subtotal,
          batch_quantity: quantity,
          batch_total: total,
          suggested_pricing: {
            wholesale: Math.round(subtotal * 1.35 * 100) / 100,
            retail: Math.round(subtotal * 2.2 * 100) / 100
          },
          currency: "INR",
          currency_symbol: "₹"
        })
      } else {
        const res = await calculateCostEstimate({
          fabric_type: fabricType,
          fabric_meters: fabricMeters,
          dyeing_type: dyeingType,
          printing_type: printingType,
          stitching_type: stitchingType,
          packing_type: packingType,
          transportation_type: transportType,
          quantity: quantity
        })
        setEstimate(res)
      }
    } catch (err: any) {
      setError(err.message || "Failed to calculate production cost.")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFabricMeters(1.5)
    setQuantity(1000)
    if (fabrics.length) setFabricType(fabrics[0].fabric_type)
    if (dyeingOpts.length) setDyeingType(dyeingOpts[0].fabric_type)
    if (printingOpts.length) setPrintingType(printingOpts[0].fabric_type)
    if (stitchingOpts.length) setStitchingType(stitchingOpts[0].fabric_type)
    if (packingOpts.length) setPackingType(packingOpts[0].fabric_type)
    if (transportOpts.length) setTransportType(transportOpts[0].fabric_type)
    setCustomFabricCost(350)
    setCustomDyeingCost(50)
    setCustomPrintingCost(30)
    setCustomStitchingCost(80)
    setCustomPackingCost(15)
    setCustomTransportCost(10)
    setEstimate(null)
    setError("")
  }

  return (
    <div className="flex h-full overflow-hidden bg-background">
      {/* Left panel: configurations */}
      <aside className="w-80 shrink-0 border-r border-border bg-secondary/5 flex flex-col overflow-y-auto">
        <div className="p-5 border-b border-border flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold">
            <Calculator className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground">Cost Estimator</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Garment Cost Agent</p>
          </div>
        </div>

        {factorsLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span className="text-xs text-muted-foreground">Loading cost indexes...</span>
          </div>
        ) : (
          <div className="p-5 flex flex-col gap-4 flex-1">
            {/* Mode Selector Toggle */}
            <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2.5 mb-2">
              <label className="flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer flex-1" htmlFor="mode-toggle">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                Manual Entry Mode
              </label>
              <button
                id="mode-toggle"
                role="switch"
                aria-checked={isManual}
                onClick={() => setIsManual(e => !e)}
                className={`relative w-10 h-5 rounded-full transition-colors duration-300 ${isManual ? "bg-emerald-500" : "bg-secondary"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-300 ${isManual ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>

            {isManual ? (
              // ─── Manual Input Mode ──────────────────────────────────────────
              <>
                {/* Manual Fabric Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Fabric Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={customFabricCost}
                    onChange={e => setCustomFabricCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Manual Dyeing Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Droplet className="w-3.5 h-3.5" /> Dyeing Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={customDyeingCost}
                    onChange={e => setCustomDyeingCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Manual Printing Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5" /> Printing Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={customPrintingCost}
                    onChange={e => setCustomPrintingCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Manual Stitching Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" /> Stitching Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={customStitchingCost}
                    onChange={e => setCustomStitchingCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Manual Packing Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Packing Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={customPackingCost}
                    onChange={e => setCustomPackingCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Manual Transport Cost */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> Transport Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={customTransportCost}
                    onChange={e => setCustomTransportCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </>
            ) : (
              // ─── Automatic Lookup Mode ──────────────────────────────────────
              <>
                {/* Fabric */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Fabric Type
                  </label>
                  <select
                    value={fabricType}
                    onChange={e => setFabricType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {fabrics.map(f => (
                      <option key={f.fabric_type} value={f.fabric_type}>{f.fabric_type} (₹{f.cost_per_unit}/m)</option>
                    ))}
                  </select>
                </div>

                {/* Yield meters */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" /> Fabric Consumed (Meters)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      value={fabricMeters}
                      onChange={e => setFabricMeters(parseFloat(e.target.value) || 0)}
                      className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">m per item</span>
                  </div>
                </div>

                {/* Dyeing */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Droplet className="w-3.5 h-3.5" /> Dyeing / Finishing
                  </label>
                  <select
                    value={dyeingType}
                    onChange={e => setDyeingType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {dyeingOpts.map(d => (
                      <option key={d.fabric_type} value={d.fabric_type}>{d.fabric_type} (₹{d.cost_per_unit}/kg)</option>
                    ))}
                  </select>
                </div>

                {/* Printing */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5" /> Printing Process
                  </label>
                  <select
                    value={printingType}
                    onChange={e => setPrintingType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {printingOpts.map(p => (
                      <option key={p.fabric_type} value={p.fabric_type}>{p.fabric_type} (₹{p.cost_per_unit} / unit)</option>
                    ))}
                  </select>
                </div>

                {/* Stitching */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" /> Stitching Complexity
                  </label>
                  <select
                    value={stitchingType}
                    onChange={e => setStitchingType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {stitchingOpts.map(s => (
                      <option key={s.fabric_type} value={s.fabric_type}>{s.fabric_type} (₹{s.cost_per_unit}/pc)</option>
                    ))}
                  </select>
                </div>

                {/* Packing */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Packing Type
                  </label>
                  <select
                    value={packingType}
                    onChange={e => setPackingType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {packingOpts.map(p => (
                      <option key={p.fabric_type} value={p.fabric_type}>{p.fabric_type} (₹{p.cost_per_unit}/pc)</option>
                    ))}
                  </select>
                </div>

                {/* Transport */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> Logistics & Transport
                  </label>
                  <select
                    value={transportType}
                    onChange={e => setTransportType(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                  >
                    {transportOpts.map(t => (
                      <option key={t.fabric_type} value={t.fabric_type}>{t.fabric_type} (₹{t.cost_per_unit} / unit)</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Batch volume */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Batch Order Quantity
              </label>
              <input
                type="number"
                step="100"
                min="50"
                value={quantity}
                onChange={e => setQuantity(parseInt(e.target.value) || 0)}
                className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="flex flex-col gap-2 mt-4">
              <button
                onClick={handleEstimate}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl py-3 text-sm font-semibold shadow-lg shadow-emerald-500/10 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                Calculate Estimate
              </button>
              {estimate && (
                <button
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary/40 rounded-lg py-2 transition-all"
                >
                  <RefreshCcw className="w-3 h-3" /> Reset Values
                </button>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Main panel: calculations output */}
      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {!estimate && !loading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-center p-12"
            >
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 text-emerald-400">
                <Receipt className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Cost Estimation Agent</h2>
              <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                Configure production details, yields, and batch sizes in the left configurations panel, 
                then click calculate to generate an interactive financial model.
              </p>
            </motion.div>
          )}

          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full gap-3"
            >
              <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
              <p className="text-sm text-muted-foreground">Running financial matrix...</p>
            </motion.div>
          )}

          {error && !loading && (
            <motion.div key="error" className="flex items-center justify-center h-full">
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-6 text-center max-w-sm">
                <AlertCircle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
                <p className="text-rose-300 font-semibold">{error}</p>
              </div>
            </motion.div>
          )}

          {estimate && !loading && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 max-w-4xl mx-auto space-y-6"
            >
              {/* Fabric Preview Visual Banner */}
              {!isManual && (
                <div className="relative w-full h-44 rounded-2xl overflow-hidden border border-border shadow-md bg-secondary/20 shrink-0">
                  <img
                    src={getFabricImage(fabricType)}
                    alt={fabricType}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent" />
                  <div className="absolute bottom-4 left-5">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider bg-emerald-500/10 px-2.5 py-1 border border-emerald-500/20 rounded-full backdrop-blur-sm">
                      Selected Material Visual
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1.5 drop-shadow-md">{fabricType} Swatch</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{fabricMeters} meters consumed per garment unit</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-emerald-400" /> Estimated Production Cost Model
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Rates parsed directly from the manufacturing indexes</p>
                </div>
              </div>

              {/* Total Summary Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-secondary/20 border border-border rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Garment Unit Cost</span>
                  <div className="text-3xl font-black text-foreground mt-2">₹{estimate.unit_cost}</div>
                  <span className="text-[10px] text-muted-foreground mt-1">all processes included</span>
                </div>
                <div className="bg-secondary/20 border border-border rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Batch Quantity</span>
                  <div className="text-3xl font-black text-foreground mt-2">{estimate.batch_quantity.toLocaleString()}</div>
                  <span className="text-[10px] text-muted-foreground mt-1">items per manufacturing run</span>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">Total Batch Investment</span>
                  <div className="text-3xl font-black text-emerald-400 mt-2">₹{estimate.batch_total.toLocaleString()}</div>
                  <span className="text-[10px] text-muted-foreground mt-1">FOB (Free On Board) estimate</span>
                </div>
              </div>

              {/* Breakdown Matrix */}
              <div className="bg-secondary/15 border border-border rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" /> Cost Element Breakdown
                </h3>
                <div className="space-y-3">
                  {[
                    { label: "Fabric Cost", val: estimate.breakdown.fabric.total, name: `${estimate.breakdown.fabric.name} (${estimate.breakdown.fabric.quantity}m)`, pct: (estimate.breakdown.fabric.total / estimate.unit_cost) * 100 },
                    { label: "Dyeing / Finish", val: estimate.breakdown.dyeing.total, name: estimate.breakdown.dyeing.name, pct: (estimate.breakdown.dyeing.total / estimate.unit_cost) * 100 },
                    { label: "Printing Process", val: estimate.breakdown.printing.total, name: estimate.breakdown.printing.name, pct: (estimate.breakdown.printing.total / estimate.unit_cost) * 100 },
                    { label: "Stitching / Sewing", val: estimate.breakdown.stitching.total, name: estimate.breakdown.stitching.name, pct: (estimate.breakdown.stitching.total / estimate.unit_cost) * 100 },
                    { label: "Packaging Setup", val: estimate.breakdown.packing.total, name: estimate.breakdown.packing.name, pct: (estimate.breakdown.packing.total / estimate.unit_cost) * 100 },
                    { label: "Logistics Transport", val: estimate.breakdown.transportation.total, name: estimate.breakdown.transportation.name, pct: (estimate.breakdown.transportation.total / estimate.unit_cost) * 100 },
                  ].map(item => (
                    <div key={item.label} className="flex flex-col gap-1.5 p-3 rounded-xl bg-secondary/20 border border-border/30 hover:border-emerald-500/20 transition-all">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-foreground">{item.label}</span>
                        <span className="text-muted-foreground">{item.name}</span>
                        <span className="text-foreground">₹{item.val.toFixed(2)}</span>
                      </div>
                      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pricing Guidance */}
              <div className="bg-secondary/15 border border-border rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-400" /> Suggested Pricing & Margin Models
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-secondary/30 border border-border/40">
                    <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block mb-1">Wholesale FOB (35% Margin)</span>
                    <div className="text-2xl font-bold text-foreground">₹{estimate.suggested_pricing.wholesale}</div>
                    <p className="text-xs text-muted-foreground mt-1">Suggested pricing for agents and distributors</p>
                  </div>
                  <div className="p-4 rounded-xl bg-secondary/30 border border-border/40">
                    <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block mb-1">Retail Target (120% Markup)</span>
                    <div className="text-2xl font-bold text-foreground">₹{estimate.suggested_pricing.retail}</div>
                    <p className="text-xs text-muted-foreground mt-1">Suggested retail shopfloor price tag</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
