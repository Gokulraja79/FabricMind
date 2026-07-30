import { useState, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  ScanLine, Upload, Image as ImageIcon, CheckCircle2, AlertTriangle,
  Loader2, RefreshCcw, Sparkles, ZoomIn, ZoomOut, Grid3x3,
  ShieldCheck, ShieldAlert, Info, X, FlameKindling, BarChart3,
  ChevronRight, Eye, Camera
} from "lucide-react"
import { detectDefects, detectDefectsByFilename } from "@/lib/api"

// ─── Sample Dataset Images ────────────────────────────────────────────────────
const SAMPLE_IMAGES = [
  {
    name: "001-003.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-003.png",
    label: "Cotton-Poly",
    tag: "Defected",
    tagColor: "text-red-400 bg-red-400/10 border-red-400/30",
    fabricType: "Cotton-Polyester Blend",
    category: "001",
  },
  {
    name: "001-025.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-025.png",
    label: "Cotton-Poly",
    tag: "Defected",
    tagColor: "text-red-400 bg-red-400/10 border-red-400/30",
    fabricType: "Cotton-Polyester Blend",
    category: "001",
  },
  {
    name: "001-001.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-001.png",
    label: "Cotton-Poly",
    tag: "Clean",
    tagColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
    fabricType: "Cotton-Polyester Blend",
    category: "001",
  },
  {
    name: "002-129.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/002/002-129.png",
    label: "Linen-Poly",
    tag: "Defected",
    tagColor: "text-red-400 bg-red-400/10 border-red-400/30",
    fabricType: "Linen-Polyester Blend",
    category: "002",
  },
  {
    name: "003-010.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/003/003-010.png",
    label: "Denim-Poly",
    tag: "Defected",
    tagColor: "text-red-400 bg-red-400/10 border-red-400/30",
    fabricType: "Denim-Polyester Blend",
    category: "003",
  },
  {
    name: "006-015.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/006/006-015.png",
    label: "Satin-Core",
    tag: "Defected",
    tagColor: "text-red-400 bg-red-400/10 border-red-400/30",
    fabricType: "Satin Core Fabric",
    category: "006",
  },
  {
    name: "006-001.png",
    path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/006/006-001.png",
    label: "Satin-Core",
    tag: "Clean",
    tagColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
    fabricType: "Satin Core Fabric",
    category: "006",
  },
]

// ─── SVG background pattern ────────────────────────────────────────────────────
const GridPattern = () => (
  <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="1" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#grid)" />
  </svg>
)

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <div className={`flex items-center gap-3 bg-secondary/30 border border-border rounded-xl px-4 py-3`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-bold text-foreground">{value}</div>
      </div>
    </div>
  )
}

// ─── Defect Grid Overlay ───────────────────────────────────────────────────────
function DefectGridOverlay({ grid, gridW, gridH }: { grid: number[][]; gridW: number; gridH: number }) {
  const defectCount = grid.flat().filter(v => v === 1).length
  const totalCells = gridW * gridH
  return (
    <div
      className="absolute inset-0 pointer-events-none"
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

// ─── Result Panel ─────────────────────────────────────────────────────────────
function ResultPanel({ result, imageUrl, fileName, onClear }: {
  result: any; imageUrl: string; fileName: string; onClear: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const defectPct = result.defect_percentage
  const hasDefect = result.has_defect
  const grid = result.grid as number[][]
  const gridW = result.grid_w || 16
  const gridH = result.grid_h || 16
  const defectCells = grid.flat().filter(v => v === 1).length
  const totalCells = gridW * gridH

  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto"
    >
      {/* Status Banner */}
      <div className={`rounded-2xl border p-4 mb-6 flex items-center gap-4 ${
        hasDefect
          ? "bg-red-500/10 border-red-500/30"
          : "bg-emerald-500/10 border-emerald-500/30"
      }`}>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          hasDefect ? "bg-red-500/20" : "bg-emerald-500/20"
        }`}>
          {hasDefect
            ? <ShieldAlert className="w-6 h-6 text-red-400" />
            : <ShieldCheck className="w-6 h-6 text-emerald-400" />}
        </div>
        <div className="flex-1">
          <h3 className={`text-lg font-bold ${hasDefect ? "text-red-300" : "text-emerald-300"}`}>
            {hasDefect ? "⚠ Fabric Defect Detected" : "✓ No Defects Found"}
          </h3>
          <p className="text-sm text-muted-foreground">
            {hasDefect
              ? `${defectPct}% of the fabric surface has anomalies in ${defectCells} of ${totalCells} grid zones.`
              : "The fabric surface appears clean with no detectable anomalies."}
          </p>
        </div>
        <button
          onClick={onClear}
          className="w-8 h-8 rounded-full bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Image + Grid */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-secondary/20 border border-border rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Grid3x3 className="w-4 h-4 text-blue-400" />
                Interactive Defect Map
              </h4>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoom(z => Math.min(z + 0.25, 2))}
                  className="w-7 h-7 rounded-lg bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoom(z => Math.max(z - 0.25, 0.5))}
                  className="w-7 h-7 rounded-lg bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-muted-foreground">{Math.round(zoom * 100)}%</span>
              </div>
            </div>

            <div className="flex items-center justify-center overflow-auto rounded-xl bg-secondary/30 p-4">
              <div
                className="relative rounded-xl overflow-hidden shadow-2xl border border-border/30"
                style={{ width: `${256 * zoom}px`, height: `${256 * zoom}px` }}
              >
                <img
                  src={imageUrl}
                  alt="Fabric under analysis"
                  className="w-full h-full object-cover"
                />
                <DefectGridOverlay grid={grid} gridW={gridW} gridH={gridH} />
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-red-600/50 border border-red-600/70 inline-block" />
                Defect zone
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm border border-border inline-block" />
                Normal zone
              </span>
            </div>
          </div>
        </div>

        {/* Right: Metrics */}
        <div className="lg:col-span-2 space-y-4">
          {/* File info */}
          <div className="bg-secondary/20 border border-border rounded-2xl p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">File Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Filename</span>
                <span className="font-mono text-xs text-foreground truncate max-w-[120px]">{fileName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Grid Size</span>
                <span className="font-semibold text-foreground">{gridW} × {gridH}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Zones</span>
                <span className="font-semibold text-foreground">{totalCells}</span>
              </div>
            </div>
          </div>

          {/* Defect Percentage Gauge */}
          <div className="bg-secondary/20 border border-border rounded-2xl p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" /> Defect Analysis
            </h4>
            <div className="flex items-end justify-between mb-2">
              <span className={`text-4xl font-black ${hasDefect ? "text-red-400" : "text-emerald-400"}`}>
                {defectPct}%
              </span>
              <span className="text-xs text-muted-foreground mb-1">of surface</span>
            </div>
            <div className="w-full h-3 bg-secondary rounded-full overflow-hidden mb-3">
              <motion.div
                className={`h-full rounded-full ${hasDefect ? "bg-gradient-to-r from-red-600 to-rose-500" : "bg-gradient-to-r from-emerald-500 to-teal-400"}`}
                initial={{ width: 0 }}
                animate={{ width: `${defectPct}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2 text-center">
                <div className="text-red-400 font-bold text-sm">{defectCells}</div>
                <div className="text-muted-foreground">Defect Zones</div>
              </div>
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 text-center">
                <div className="text-emerald-400 font-bold text-sm">{totalCells - defectCells}</div>
                <div className="text-muted-foreground">Clean Zones</div>
              </div>
            </div>
          </div>

          {/* Severity */}
          <div className={`rounded-2xl border p-4 ${
            defectPct === 0 ? "bg-emerald-500/5 border-emerald-500/20" :
            defectPct < 10 ? "bg-amber-500/5 border-amber-500/20" :
            defectPct < 30 ? "bg-orange-500/5 border-orange-500/20" :
            "bg-red-500/5 border-red-500/20"
          }`}>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Severity Level</h4>
            <p className={`text-sm font-bold ${
              defectPct === 0 ? "text-emerald-400" :
              defectPct < 10 ? "text-amber-400" :
              defectPct < 30 ? "text-orange-400" :
              "text-red-400"
            }`}>
              {defectPct === 0 ? "✓ No Defect — Pass"
              : defectPct < 10 ? "⚡ Minor — Review Recommended"
              : defectPct < 30 ? "⚠ Moderate — Needs Attention"
              : "🚫 Severe — Reject Batch"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {defectPct === 0 ? "Fabric meets quality standards."
              : defectPct < 10 ? "Small anomalies detected. May be acceptable."
              : defectPct < 30 ? "Significant defects. Flag for manual inspection."
              : "High defect rate. Fabric should not proceed to production."}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DefectDetection() {
  const [result, setResult] = useState<any>(null)
  const [imageUrl, setImageUrl] = useState("")
  const [fileName, setFileName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const runDetection = async (file: File) => {
    setLoading(true)
    setError("")
    setResult(null)
    setImageUrl(URL.createObjectURL(file))
    setFileName(file.name)
    try {
      const res = await detectDefects(file)
      setResult(res)
    } catch (err: any) {
      setError(err.message || "Detection failed")
    } finally {
      setLoading(false)
    }
  }

  const runSampleDetection = async (sample: typeof SAMPLE_IMAGES[0]) => {
    setLoading(true)
    setError("")
    setResult(null)
    setImageUrl(sample.path)
    setFileName(sample.name)
    try {
      const res = await detectDefectsByFilename(sample.name)
      setResult(res)
    } catch (err: any) {
      setError(err.message || "Detection failed")
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) runDetection(file)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) runDetection(file)
  }

  const handleClear = () => {
    setResult(null)
    setImageUrl("")
    setFileName("")
    setError("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-background">

      {/* ── Hero Banner ───────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 border-b border-border shrink-0">
        <GridPattern />
        {/* Animated radial glow */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-600/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 px-8 py-10 max-w-5xl mx-auto">
          <div className="flex items-start gap-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <ScanLine className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-black text-white">AI Fabric Defect Detection</h1>
                <span className="text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full px-2.5 py-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI Powered
                </span>
              </div>
              <p className="text-sm text-blue-200/70 leading-relaxed max-w-2xl">
                Upload any fabric image or select from our dataset. Our computer vision AI maps defects 
                across a 16×16 spatial grid, calculates defect percentage, and assigns a severity level 
                to help you make informed quality control decisions.
              </p>
              <div className="flex flex-wrap gap-3 mt-4">
                <StatCard icon={Grid3x3} label="Detection Grid" value="16 × 16 Zones" color="bg-blue-500/20 text-blue-400" />
                <StatCard icon={Eye} label="Dataset Images" value="7 Samples" color="bg-violet-500/20 text-violet-400" />
                <StatCard icon={Camera} label="Custom Upload" value="Any Format" color="bg-teal-500/20 text-teal-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <div className="flex-1 p-6 max-w-5xl mx-auto w-full">
        <AnimatePresence mode="wait">

          {/* Loading State */}
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-24 gap-6"
            >
              {imageUrl && (
                <div className="relative w-48 h-48 rounded-2xl overflow-hidden border border-border/50 shadow-xl">
                  <img src={imageUrl} alt="Analyzing" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-[2px] flex items-center justify-center">
                    <div className="relative">
                      <div className="absolute inset-0 rounded-full border-2 border-blue-400/20 animate-ping scale-150" />
                      <div className="w-12 h-12 rounded-full bg-blue-500/30 border border-blue-400/40 flex items-center justify-center">
                        <ScanLine className="w-6 h-6 text-blue-400 animate-pulse" />
                      </div>
                    </div>
                  </div>
                  {/* Scan line animation */}
                  <motion.div
                    className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent"
                    animate={{ top: ["0%", "100%", "0%"] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  />
                </div>
              )}
              <div className="text-center">
                <div className="text-sm font-semibold text-foreground mb-1">Scanning fabric surface...</div>
                <div className="text-xs text-muted-foreground">Running AI anomaly detection across 256 grid zones</div>
              </div>
              <div className="flex gap-1">
                {[0, 0.15, 0.3].map((d, i) => (
                  <motion.div key={i} className="w-2 h-2 rounded-full bg-blue-400"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, delay: d, repeat: Infinity }} />
                ))}
              </div>
            </motion.div>
          )}

          {/* Result State */}
          {!loading && result && (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-6">
              <ResultPanel
                result={result}
                imageUrl={imageUrl}
                fileName={fileName}
                onClear={handleClear}
              />
            </motion.div>
          )}

          {/* Error State */}
          {!loading && error && (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                <AlertTriangle className="w-7 h-7 text-red-400" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-red-300">Detection Failed</p>
                <p className="text-sm text-muted-foreground mt-1">{error}</p>
              </div>
              <button onClick={handleClear}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-xl px-4 py-2 transition-all">
                <RefreshCcw className="w-4 h-4" /> Try Again
              </button>
            </motion.div>
          )}

          {/* Idle State */}
          {!loading && !result && !error && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 py-4">

              {/* Upload Drop Zone */}
              <div>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-blue-400" /> Upload Custom Fabric Image
                </h2>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-300 ${
                    dragOver
                      ? "border-blue-500/70 bg-blue-500/10"
                      : "border-border hover:border-blue-500/40 hover:bg-secondary/30 bg-secondary/10"
                  }`}
                >
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                  
                  {/* Animated upload icon */}
                  <motion.div
                    className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center"
                    animate={dragOver ? { scale: 1.1 } : { scale: 1 }}
                  >
                    <Upload className={`w-8 h-8 transition-colors ${dragOver ? "text-blue-400" : "text-blue-500/70"}`} />
                  </motion.div>

                  <div className="text-center">
                    <p className="font-semibold text-foreground">
                      {dragOver ? "Drop to scan" : "Drag & drop or click to upload"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">PNG, JPG, WEBP • Any fabric image</p>
                  </div>

                  {/* Corner decoration */}
                  <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-blue-500/30 rounded-tl-lg" />
                  <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-blue-500/30 rounded-tr-lg" />
                  <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-blue-500/30 rounded-bl-lg" />
                  <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-blue-500/30 rounded-br-lg" />
                </div>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">or try a sample from the dataset</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* Sample Images Grid */}
              <div>
                <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-violet-400" /> TFD Dataset Samples
                  <span className="text-xs font-normal text-muted-foreground ml-1">({SAMPLE_IMAGES.length} images)</span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
                  {SAMPLE_IMAGES.map((sample, i) => (
                    <motion.button
                      key={sample.name}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => runSampleDetection(sample)}
                      className="group relative rounded-2xl overflow-hidden border border-border hover:border-blue-500/40 bg-secondary/20 hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300 flex flex-col"
                    >
                      {/* Image */}
                      <div className="relative aspect-square overflow-hidden bg-secondary/40">
                        <img
                          src={sample.path}
                          alt={sample.label}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none"
                          }}
                        />
                        {/* Overlay on hover */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-white/20 backdrop-blur-sm rounded-full p-2">
                            <ScanLine className="w-5 h-5 text-white" />
                          </div>
                        </div>
                        {/* Tag */}
                        <div className="absolute top-1.5 left-1.5">
                          <span className={`text-[10px] font-bold border rounded-full px-1.5 py-0.5 ${sample.tagColor}`}>
                            {sample.tag}
                          </span>
                        </div>
                      </div>
                      {/* Card footer */}
                      <div className="p-2 text-left">
                        <div className="text-xs font-semibold text-foreground truncate">{sample.label}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{sample.name}</div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* How it works section */}
              <div className="bg-secondary/10 border border-border rounded-2xl p-5">
                <h2 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-400" /> How It Works
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { step: "01", icon: Upload, title: "Upload Image", desc: "Upload any fabric image or select a sample from the TFD dataset" },
                    { step: "02", icon: ScanLine, title: "AI Scans", desc: "Multi-channel anomaly detection analyzes grayscale, color, and local variance across 256 zones" },
                    { step: "03", icon: BarChart3, title: "Get Results", desc: "See defect zones highlighted on the interactive grid with severity score and QC recommendation" },
                  ].map(({ step, icon: Icon, title, desc }) => (
                    <div key={step} className="flex gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-0.5">Step {step}</div>
                        <div className="text-sm font-semibold text-foreground">{title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
