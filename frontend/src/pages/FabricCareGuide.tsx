import { useState, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getFabricCareGuide } from "@/lib/api"
import {
  Droplets,
  Wind,
  Thermometer,
  Box,
  AlertTriangle,
  Clock,
  Printer,
  Download,
  ShieldAlert,
  ShieldCheck,
  CheckCircle,
  FileText,
  Settings,
  XCircle,
  Info
} from "lucide-react"

export default function FabricCareGuide() {
  const [searchParams] = useSearchParams()
  const fabricQuery = searchParams.get("fabric") || "Cotton"

  const [isLoading, setIsLoading] = useState(false)
  const [guide, setGuide] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadGuide() {
      setIsLoading(true)
      setError(null)
      try {
        const data = await getFabricCareGuide(fabricQuery)
        setGuide(data)
      } catch (err: any) {
        setError(err.message || "Failed to load care guide.")
      } finally {
        setIsLoading(false)
      }
    }
    loadGuide()
  }, [fabricQuery])

  const handlePrint = () => {
    window.print()
  }

  // Helper to determine color based on care score
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500"
    if (score >= 60) return "text-amber-500"
    return "text-red-500"
  }
  
  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-emerald-500/20 border-emerald-500/30"
    if (score >= 60) return "bg-amber-500/20 border-amber-500/30"
    return "bg-red-500/20 border-red-500/30"
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[500px]">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-blue-500 animate-spin"></div>
          <Settings className="w-6 h-6 text-blue-500" />
        </div>
        <p className="mt-4 text-muted-foreground animate-pulse">Analyzing fabric properties and generating care guide...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 p-8 flex flex-col items-center justify-center">
        <XCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-foreground">Error Loading Guide</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
      </div>
    )
  }

  if (!guide) return null

  return (
    <div className="flex-1 overflow-auto bg-background/50">
      <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-8 pb-32">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border/50 pb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Fabric Care & Maintenance Agent
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-foreground tracking-tight">
              {guide.fabric_name} <span className="text-muted-foreground font-light">Care Guide</span>
            </h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-secondary hover:bg-secondary/80 text-foreground rounded-xl flex items-center gap-2 transition-colors text-sm font-medium border border-border"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center gap-2 transition-colors text-sm font-medium shadow-md shadow-blue-500/20"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className={`p-6 rounded-3xl border flex flex-col justify-center items-center text-center ${getScoreBg(guide.care_score)}`}>
            <div className={`text-5xl font-black mb-2 ${getScoreColor(guide.care_score)}`}>{guide.care_score}%</div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Care Score</h3>
            <p className="text-xs text-muted-foreground mt-2 max-w-[250px]">{guide.care_score_explanation}</p>
          </div>
          
          <div className="p-6 rounded-3xl border border-border bg-secondary/20 flex flex-col justify-center items-center text-center">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">Maintenance Level</h3>
            <div className="text-3xl font-bold text-foreground">{guide.maintenance_level}</div>
            <p className="text-xs text-muted-foreground mt-2">Overall effort required</p>
          </div>

          <div className="p-6 rounded-3xl border border-border bg-secondary/20 flex flex-col justify-center items-center text-center">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">Expected Lifespan</h3>
            <div className="text-3xl font-bold text-foreground flex items-center gap-2">
              <Clock className="w-8 h-8 text-blue-400" />
              {guide.expected_lifespan}
            </div>
            <p className="text-xs text-muted-foreground mt-2">With proper maintenance</p>
          </div>
        </div>

        {/* Detailed Instructions Grid */}
        <h2 className="text-2xl font-bold text-foreground mt-12 border-b border-border/30 pb-4 flex items-center gap-2">
          <FileText className="w-6 h-6 text-blue-400" />
          Detailed Instructions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {/* Washing */}
          <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Droplets className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Washing</h3>
            </div>
            <ul className="space-y-4">
              <li className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Method</span>
                <span className="text-sm font-medium text-foreground">{guide.washing.method}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Temperature</span>
                <span className="text-sm font-medium text-foreground">{guide.washing.temperature}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Detergent</span>
                <span className="text-sm font-medium text-foreground">{guide.washing.detergent}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Bleach</span>
                <span className="text-sm font-medium text-foreground">{guide.washing.bleach}</span>
              </li>
            </ul>
          </div>

          {/* Drying & Ironing */}
          <div className="flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:bg-secondary/30 transition-colors flex-1">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                  <Wind className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Drying</h3>
              </div>
              <ul className="space-y-4">
                <li className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Method</span>
                  <span className="text-sm font-medium text-foreground">{guide.drying.method}</span>
                </li>
                <li className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Heat Level</span>
                  <span className="text-sm font-medium text-foreground">{guide.drying.heat}</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:bg-secondary/30 transition-colors flex-1">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                  <Thermometer className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Ironing</h3>
              </div>
              <ul className="space-y-4">
                <li className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Heat Level</span>
                  <span className="text-sm font-medium text-foreground">{guide.ironing.heat}</span>
                </li>
                <li className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Steam Recommendation</span>
                  <span className="text-sm font-medium text-foreground">{guide.ironing.steam}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <Box className="w-5 h-5 text-indigo-400" />
              <h3 className="text-lg font-bold text-foreground">Storage</h3>
            </div>
            <p className="text-sm text-foreground mb-2"><span className="text-muted-foreground font-semibold">Method:</span> {guide.storage.method}</p>
            <p className="text-sm text-foreground"><span className="text-muted-foreground font-semibold">Environment:</span> {guide.storage.environment}</p>
          </div>

          <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <h3 className="text-lg font-bold text-foreground">Risks</h3>
            </div>
            <p className="text-sm text-foreground mb-2"><span className="text-muted-foreground font-semibold">Shrinkage:</span> {guide.shrinkage_risk}</p>
            <p className="text-sm text-foreground"><span className="text-muted-foreground font-semibold">Wrinkling:</span> {guide.wrinkle_level}</p>
          </div>

          {guide.professional_care_recommended && (
            <div className="p-6 rounded-3xl bg-blue-500/10 border border-blue-500/30 flex flex-col justify-center items-center text-center">
              <ShieldAlert className="w-10 h-10 text-blue-500 mb-3" />
              <h3 className="text-lg font-bold text-foreground">Professional Care</h3>
              <p className="text-xs text-muted-foreground mt-2">Dry cleaning or professional care is highly recommended for this fabric.</p>
            </div>
          )}
        </div>

        {/* Special Tips */}
        {guide.special_tips && guide.special_tips.length > 0 && (
          <div className="mt-8 p-6 md:p-8 rounded-3xl bg-secondary/20 border border-border/60">
            <h3 className="text-xl font-bold text-foreground flex items-center gap-3 mb-6">
              <Info className="w-6 h-6 text-emerald-400" />
              Special Care Tips
            </h3>
            <ul className="space-y-4">
              {guide.special_tips.map((tip: str, idx: number) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground/90">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

      </div>
    </div>
  )
}
