import { useState, useEffect } from "react"
import { Factory, Search, MapPin, Sparkles, ExternalLink, Info, Map } from "lucide-react"
import ReactMarkdown from "react-markdown"
import { useSearchParams } from "react-router-dom"
import { manufacturerAgentQuery } from "@/lib/api"

export default function ManufacturerAgent() {
  const [searchParams] = useSearchParams()
  const initialFabric = searchParams.get("fabric") || ""
  
  const [query, setQuery] = useState(initialFabric)
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<{
    answer: string
    manufacturerCards: any[]
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialFabric) {
      performSearch(initialFabric)
    }
  }, [initialFabric])

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return

    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await manufacturerAgentQuery({ fabric: searchQuery })
      setResult({
        answer: response.answer,
        manufacturerCards: response.manufacturer_cards || [],
      })
    } catch (err: any) {
      setError(err.message || "Failed to search manufacturers")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    performSearch(query)
  }

  return (
    <div className="flex-1 h-full w-full p-8 md:p-12 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-border/40 pb-6">
          <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center gap-2">
            <Factory className="w-8 h-8 text-indigo-500" />
            Manufacturer Intelligence
          </h1>
          <p className="text-muted-foreground mt-2">
            Search for verified global and local manufacturers that specialize in producing specific fabrics or blends.
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-secondary/20 border border-border/40 p-6 rounded-3xl">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter a fabric name (e.g., 'Organic Cotton', 'Silk Blend', 'Denim')"
                className="w-full pl-12 pr-4 py-4 rounded-xl border border-border/50 bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-shadow"
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-indigo-500/20 disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Searching...
                </>
              ) : (
                "Find Manufacturers"
              )}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Agent Summary */}
            <div className="prose prose-base dark:prose-invert max-w-none text-foreground/90 bg-secondary/10 p-6 rounded-2xl border border-border/30">
              <ReactMarkdown>{result.answer.split("You can view their detailed profiles")[0]}</ReactMarkdown>
            </div>

            {/* Manufacturer Cards Grid */}
            {result.manufacturerCards.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {result.manufacturerCards.map((mfg: any, idx: number) => (
                  <div key={idx} className="bg-secondary/20 border border-border rounded-2xl p-6 hover:bg-secondary/40 transition-colors shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h5 className="font-bold text-foreground text-xl">{mfg.Company_Name}</h5>
                        <div className="flex items-center text-sm text-muted-foreground mt-1 gap-1.5">
                          <MapPin className="w-4 h-4" />
                          {mfg.City}, {mfg.Country}
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="relative flex items-center justify-center w-14 h-14">
                          <svg className="w-full h-full transform -rotate-90">
                            <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-secondary" />
                            <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="4" fill="transparent"
                              strokeDasharray="150.7" strokeDashoffset={150.7 - (150.7 * mfg.ai_match_score) / 100}
                              className="text-emerald-500 transition-all duration-1000 ease-out" />
                          </svg>
                          <span className="absolute text-sm font-bold text-emerald-400">{mfg.ai_match_score}%</span>
                        </div>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1.5 font-semibold">Match Score</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-5">
                      <div className="bg-background/60 rounded-xl p-3 border border-border/30">
                        <span className="text-xs text-muted-foreground block mb-1">Capacity</span>
                        <span className="text-sm font-semibold text-foreground truncate block" title={mfg.Manufacturing_Capacity}>{mfg.Manufacturing_Capacity}</span>
                      </div>
                      <div className="bg-background/60 rounded-xl p-3 border border-border/30">
                        <span className="text-xs text-muted-foreground block mb-1">Certifications</span>
                        <span className="text-sm font-semibold text-foreground truncate block" title={mfg.Certifications}>{mfg.Certifications || 'Standard'}</span>
                      </div>
                    </div>

                    <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4 mb-5">
                      <p className="text-sm text-indigo-200 flex gap-2.5 items-start">
                        <Sparkles className="w-4.5 h-4.5 text-indigo-400 flex-shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{mfg.reason_for_recommendation}</span>
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <a href={mfg.Google_Maps_Link || '#'} target="_blank" rel="noreferrer" 
                        className="flex-1 bg-secondary text-foreground hover:bg-secondary/80 py-2.5 rounded-xl text-sm font-semibold flex justify-center items-center gap-2 transition-colors">
                        <Map className="w-4 h-4" />
                        Directions
                      </a>
                      <a href={mfg.Website ? (mfg.Website.startsWith('http') ? mfg.Website : `https://${mfg.Website}`) : '#'} target="_blank" rel="noreferrer" 
                        className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700 py-2.5 rounded-xl text-sm font-semibold flex justify-center items-center gap-2 transition-colors">
                        <ExternalLink className="w-4 h-4" />
                        Website
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
