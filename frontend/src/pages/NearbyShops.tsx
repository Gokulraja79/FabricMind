import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  MapPin, Navigation, Search, Star, Phone, Clock, Globe,
  Filter, RefreshCw, Loader2, ChevronRight, Sparkles,
  Store, Wifi, WifiOff, SlidersHorizontal, X, Map,
  AlertCircle, CheckCircle2, ArrowUpDown
} from "lucide-react"
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap
} from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { fetchNearbyShops } from "@/lib/api"

// ─── Fix Leaflet default icon path for Vite ────────────────────────────────
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

// ─── Types ─────────────────────────────────────────────────────────────────
interface Shop {
  name: string
  address: string
  lat: number
  lon: number
  distance_km: number
  rating: number
  fabric_types: string[]
  phone: string
  opening_hours: string
  website: string
  is_recommended: boolean
  source: string
}

// ─── Custom map pin icons ──────────────────────────────────────────────────
function createPinIcon(color: string, isSelected: boolean) {
  const size = isSelected ? 44 : 32
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 40">
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
        </filter>
      </defs>
      <path d="M16 0C9.4 0 4 5.4 4 12c0 9 12 28 12 28S28 21 28 12C28 5.4 22.6 0 16 0z"
        fill="${color}" filter="url(#shadow)"/>
      <circle cx="16" cy="12" r="6" fill="white" opacity="0.9"/>
      <circle cx="16" cy="12" r="3" fill="${color}"/>
    </svg>
  `
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [size, size * 1.25],
    iconAnchor: [size / 2, size * 1.25],
    popupAnchor: [0, -size],
  })
}

function getRatingColor(rating: number): string {
  if (rating >= 4.0) return "#22c55e"
  if (rating >= 3.0) return "#eab308"
  return "#ef4444"
}

// ─── Map fly-to helper ─────────────────────────────────────────────────────
function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 })
  }, [center, zoom, map])
  return null
}

// ─── Star Rating display ───────────────────────────────────────────────────
function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3 h-3 ${i <= Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
        />
      ))}
      <span className="text-xs font-semibold text-foreground ml-0.5">{rating.toFixed(1)}</span>
    </div>
  )
}

// ─── Shop Card ─────────────────────────────────────────────────────────────
function ShopCard({
  shop, index, isSelected, onClick,
}: {
  shop: Shop; index: number; isSelected: boolean; onClick: () => void
}) {
  const ratingColor = getRatingColor(shop.rating)
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      className={`relative cursor-pointer rounded-2xl border p-4 transition-all duration-200 group ${
        isSelected
          ? "border-primary/60 bg-primary/5 shadow-lg shadow-primary/10"
          : "border-border bg-secondary/20 hover:border-primary/30 hover:bg-secondary/40"
      }`}
    >
      {/* Recommended badge */}
      {shop.is_recommended && (
        <div className="absolute -top-2.5 left-4 flex items-center gap-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
          <Sparkles className="w-2.5 h-2.5" />
          AI Pick
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Name */}
          <h3 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
            {shop.name}
          </h3>

          {/* Rating */}
          <div className="mt-1 flex items-center gap-3">
            <StarRating rating={shop.rating} />
            <span
              className="text-[10px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: `${ratingColor}20`, color: ratingColor }}
            >
              {shop.rating >= 4.0 ? "Excellent" : shop.rating >= 3.0 ? "Good" : "Average"}
            </span>
          </div>

          {/* Address */}
          <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            <MapPin className="inline w-2.5 h-2.5 mr-0.5 flex-shrink-0" />
            {shop.address || "Address not available"}
          </p>

          {/* Fabric tags */}
          <div className="mt-2 flex flex-wrap gap-1">
            {shop.fabric_types.slice(0, 3).map((f) => (
              <span
                key={f}
                className="text-[10px] px-1.5 py-0.5 rounded-md bg-accent/10 text-accent-foreground border border-border/50"
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Distance pill */}
        <div className="flex-shrink-0 text-center">
          <div className="bg-secondary border border-border rounded-xl px-2.5 py-2">
            <div className="text-sm font-bold text-foreground">{shop.distance_km}</div>
            <div className="text-[10px] text-muted-foreground">km</div>
          </div>
        </div>
      </div>

      {/* Meta row */}
      <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground">
        {shop.phone && (
          <span className="flex items-center gap-0.5">
            <Phone className="w-2.5 h-2.5" /> {shop.phone}
          </span>
        )}
        {shop.opening_hours && (
          <span className="flex items-center gap-0.5">
            <Clock className="w-2.5 h-2.5" /> {shop.opening_hours}
          </span>
        )}
        <span
          className={`ml-auto flex items-center gap-0.5 ${
            shop.source === "openstreetmap" ? "text-emerald-400" : "text-yellow-400"
          }`}
        >
          {shop.source === "openstreetmap" ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
          {shop.source === "openstreetmap" ? "Live" : "Cached"}
        </span>
      </div>
    </motion.div>
  )
}

// ─── Skeleton Loader ───────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-border bg-secondary/20 p-4 space-y-2 animate-pulse">
      <div className="h-4 bg-secondary rounded w-3/4" />
      <div className="h-3 bg-secondary rounded w-1/2" />
      <div className="h-3 bg-secondary rounded w-full" />
      <div className="flex gap-1 mt-2">
        <div className="h-4 bg-secondary rounded w-14" />
        <div className="h-4 bg-secondary rounded w-14" />
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function NearbyShops() {
  const [userLoc, setUserLoc] = useState<{ lat: number; lon: number } | null>(null)
  const [shops, setShops] = useState<Shop[]>([])
  const [summary, setSummary] = useState("")
  const [dataSource, setDataSource] = useState("")
  const [loading, setLoading] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [error, setError] = useState("")
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [radiusKm, setRadiusKm] = useState(10)
  const [minRating, setMinRating] = useState(0)
  const [sortBy, setSortBy] = useState<"distance" | "rating">("distance")
  const [showFilters, setShowFilters] = useState(false)
  const [mapCenter, setMapCenter] = useState<[number, number]>([11.1085, 77.3411])
  const [mapZoom, setMapZoom] = useState(13)


  const detectGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.")
      return
    }
    setGpsLoading(true)
    setError("")
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setUserLoc({ lat: latitude, lon: longitude })
        setMapCenter([latitude, longitude])
        setMapZoom(14)
        setGpsLoading(false)
        searchShops(latitude, longitude)
      },
      (err) => {
        setGpsLoading(false)
        setError(`GPS Error: ${err.message}. Using default location (Tirupur).`)
        searchShops(11.1085, 77.3411)
      },
    )
  }, [radiusKm, searchQuery])

  // Track location on mount
  useEffect(() => {
    detectGPS()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function searchShops(lat: number, lon: number) {
    setLoading(true)
    setError("")
    setSelectedShop(null)
    try {
      const result = await fetchNearbyShops({
        lat,
        lon,
        radius_km: radiusKm,
        query: searchQuery,
        limit: 30,
      })
      setShops(result.shops || [])
      setSummary(result.summary || "")
      setDataSource(result.data_source || "")
      setMapCenter([result.search_lat, result.search_lon])
      
      if (result.data_source === "error") {
        setError(result.summary || "An error occurred fetching data.")
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to fetch shops")
    } finally {
      setLoading(false)
    }
  }

  const displayedShops = [...shops]
    .filter((s) => s.rating >= minRating)
    .sort((a, b) =>
      sortBy === "distance"
        ? a.distance_km - b.distance_km
        : b.rating - a.rating
    )

  const handleShopSelect = (shop: Shop) => {
    setSelectedShop(shop)
    setMapCenter([shop.lat, shop.lon])
    setMapZoom(16)
  }

  return (
    <div className="flex h-full overflow-hidden bg-background">
      {/* ── LEFT PANEL ─────────────────────────────────────────────────── */}
      <div className="w-[380px] flex-shrink-0 flex flex-col border-r border-border overflow-hidden">
        {/* Header */}
        <div className="px-4 pt-5 pb-3 space-y-3 border-b border-border bg-background/80 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Nearby Textile Shops</h1>
              <p className="text-[10px] text-muted-foreground">
                {dataSource === "openstreetmap" ? "Live · OpenStreetMap" : "Cached · Tirupur dataset"}
              </p>
            </div>
            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`ml-auto w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
                showFilters ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-secondary"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchShops(userLoc?.lat ?? 11.1085, userLoc?.lon ?? 77.3411)}
                placeholder="Search shops, fabrics, or locations (e.g. Coimbatore cotton)..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-border bg-secondary/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:bg-secondary/50 transition-all"
              />
            </div>
            <button
              onClick={() => searchShops(userLoc?.lat ?? 11.1085, userLoc?.lon ?? 77.3411)}
              disabled={loading}
              className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* GPS button */}
          <button
            onClick={detectGPS}
            disabled={gpsLoading || loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-primary/50 text-primary text-xs font-medium hover:bg-primary/5 disabled:opacity-50 transition-all"
          >
            {gpsLoading ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Detecting location…</>
            ) : (
              <><Navigation className="w-3.5 h-3.5" /> Use My Current Location</>
            )}
          </button>

          {/* Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden space-y-2"
              >
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-muted-foreground block mb-1">Radius (km)</label>
                    <select
                      value={radiusKm}
                      onChange={(e) => setRadiusKm(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-border bg-secondary/30 text-foreground px-2 py-1.5 focus:outline-none focus:border-primary/50"
                    >
                      {[1, 3, 5, 10, 20].map((r) => (
                        <option key={r} value={r}>{r} km</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] text-muted-foreground block mb-1">Min Rating</label>
                    <select
                      value={minRating}
                      onChange={(e) => setMinRating(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-border bg-secondary/30 text-foreground px-2 py-1.5 focus:outline-none focus:border-primary/50"
                    >
                      <option value={0}>Any</option>
                      {[3.0, 3.5, 4.0, 4.5].map((r) => (
                        <option key={r} value={r}>⭐ {r}+</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] text-muted-foreground block mb-1">Sort By</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as "distance" | "rating")}
                      className="w-full text-xs rounded-lg border border-border bg-secondary/30 text-foreground px-2 py-1.5 focus:outline-none focus:border-primary/50"
                    >
                      <option value="distance">Distance</option>
                      <option value="rating">Rating</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Summary bar */}
        {summary && !loading && (
          <div className="px-4 py-2 bg-primary/5 border-b border-border/50">
            <p className="text-[11px] text-primary/80 leading-relaxed">{summary}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mx-4 mt-3 flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>
          </div>
        )}

        {/* Shop count */}
        {!loading && displayedShops.length > 0 && (
          <div className="px-4 pt-3 pb-1 flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground">{displayedShops.length}</span> shops found
            </span>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <ArrowUpDown className="w-2.5 h-2.5" />
              {sortBy === "distance" ? "Nearest first" : "Best rated first"}
            </div>
          </div>
        )}

        {/* Shop list */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3 scrollbar-thin">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            : displayedShops.length === 0
            ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                  <Store className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No shops found</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Try increasing the search radius</p>
              </div>
            )
            : displayedShops.map((shop, i) => (
              <ShopCard
                key={`${shop.name}-${i}`}
                shop={shop}
                index={i}
                isSelected={selectedShop?.name === shop.name}
                onClick={() => handleShopSelect(shop)}
              />
            ))
          }
        </div>
      </div>

      {/* ── RIGHT PANEL — MAP ──────────────────────────────────────────── */}
      <div className="flex-1 relative overflow-hidden">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="w-full h-full"
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />

          <MapController center={mapCenter} zoom={mapZoom} />

          {/* User location circle */}
          {userLoc && (
            <>
              <Circle
                center={[userLoc.lat, userLoc.lon]}
                radius={radiusKm * 1000}
                pathOptions={{ color: "#7c3aed", fillColor: "#7c3aed", fillOpacity: 0.04, dashArray: "8 4", weight: 1.5 }}
              />
              <Marker
                position={[userLoc.lat, userLoc.lon]}
                icon={L.divIcon({
                  html: `<div style="width:14px;height:14px;border-radius:50%;background:#7c3aed;border:3px solid white;box-shadow:0 0 0 3px rgba(124,58,237,0.3)"></div>`,
                  className: "",
                  iconSize: [14, 14],
                  iconAnchor: [7, 7],
                })}
              >
                <Popup><span style={{ fontSize: 12 }}>📍 You are here</span></Popup>
              </Marker>
            </>
          )}

          {/* Shop pins */}
          {displayedShops.map((shop, i) => {
            const isSelected = selectedShop?.name === shop.name
            const color = shop.is_recommended
              ? "#f59e0b"
              : getRatingColor(shop.rating)
            return (
              <Marker
                key={`pin-${i}`}
                position={[shop.lat, shop.lon]}
                icon={createPinIcon(color, isSelected)}
                eventHandlers={{ click: () => handleShopSelect(shop) }}
              >
                <Popup maxWidth={250}>
                  <div style={{ padding: "4px 0", fontFamily: "system-ui, sans-serif" }}>
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{shop.name}</div>
                    {shop.is_recommended && (
                      <div style={{ fontSize: 10, color: "#f59e0b", marginBottom: 4, fontWeight: 600 }}>
                        ⭐ AI Top Pick
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 3 }}>{shop.address}</div>
                    <div style={{ fontSize: 11, display: "flex", gap: 8, marginTop: 4 }}>
                      <span>⭐ {shop.rating.toFixed(1)}</span>
                      <span>📍 {shop.distance_km} km</span>
                    </div>
                    {shop.phone && <div style={{ fontSize: 11, marginTop: 4 }}>📞 {shop.phone}</div>}
                    {shop.fabric_types.length > 0 && (
                      <div style={{ fontSize: 10, marginTop: 6, color: "#7c3aed" }}>
                        🧵 {shop.fabric_types.slice(0, 3).join(" · ")}
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            )
          })}
        </MapContainer>

        {/* ── Map overlay — selected shop floating card ── */}
        <AnimatePresence>
          {selectedShop && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[420px] max-w-[calc(100%-32px)] z-[1000]"
            >
              <div className="rounded-2xl border border-border bg-background/95 backdrop-blur-xl shadow-2xl p-5">
                {/* Close */}
                <button
                  onClick={() => setSelectedShop(null)}
                  className="absolute top-3 right-3 w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {selectedShop.is_recommended && (
                  <div className="flex items-center gap-1.5 mb-3">
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30">
                      <Sparkles className="w-3 h-3 text-yellow-500" />
                      <span className="text-[10px] font-bold text-yellow-500">AI Top Recommendation</span>
                    </div>
                  </div>
                )}

                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-base text-foreground truncate">{selectedShop.name}</h2>
                    <StarRating rating={selectedShop.rating} />
                    <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                      <MapPin className="inline w-3 h-3 mr-0.5" />
                      {selectedShop.address || "Address not available"}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-center bg-secondary border border-border rounded-xl px-3 py-2.5">
                    <div className="text-lg font-bold text-foreground">{selectedShop.distance_km}</div>
                    <div className="text-[10px] text-muted-foreground">km away</div>
                  </div>
                </div>

                {/* Fabric tags */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedShop.fabric_types.map((f) => (
                    <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      🧵 {f}
                    </span>
                  ))}
                </div>

                {/* Details */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  {selectedShop.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-primary" />
                      <a href={`tel:${selectedShop.phone}`} className="hover:text-primary truncate">{selectedShop.phone}</a>
                    </div>
                  )}
                  {selectedShop.opening_hours && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-primary" />
                      <span className="truncate">{selectedShop.opening_hours}</span>
                    </div>
                  )}
                  {selectedShop.website && (
                    <div className="flex items-center gap-1.5 col-span-2">
                      <Globe className="w-3 h-3 text-primary" />
                      <a
                        href={selectedShop.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary truncate"
                      >
                        {selectedShop.website}
                      </a>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex gap-2">
                  <a
                    href={`https://www.openstreetmap.org/directions?from=${userLoc?.lat ?? 11.1085},${userLoc?.lon ?? 77.3411}&to=${selectedShop.lat},${selectedShop.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Get Directions
                  </a>
                  {selectedShop.phone && (
                    <a
                      href={`tel:${selectedShop.phone}`}
                      className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Map overlay — top controls ── */}
        <div className="absolute top-4 right-4 z-[999] flex flex-col gap-2">
          <button
            onClick={() => searchShops(userLoc?.lat ?? 11.1085, userLoc?.lon ?? 77.3411)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-background/90 backdrop-blur-sm border border-border text-xs font-medium text-foreground hover:bg-background shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Refresh
          </button>

          {/* Data source badge */}
          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl bg-background/90 backdrop-blur-sm border shadow-lg text-[10px] font-medium ${
              dataSource === "openstreetmap"
                ? "border-emerald-500/30 text-emerald-400"
                : "border-yellow-500/30 text-yellow-400"
            }`}
          >
            {dataSource === "openstreetmap" ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {dataSource === "openstreetmap" ? "OpenStreetMap Live" : "Tirupur Dataset"}
          </div>
        </div>

        {/* ── Map legend ── */}
        <div className="absolute bottom-6 right-4 z-[999]">
          <div className="bg-background/90 backdrop-blur-sm border border-border rounded-xl px-3 py-2 shadow-lg space-y-1.5">
            <p className="text-[10px] font-semibold text-foreground mb-1">Rating Legend</p>
            {[
              { color: "#22c55e", label: "Excellent (4+)" },
              { color: "#eab308", label: "Good (3-4)" },
              { color: "#ef4444", label: "Average (<3)" },
              { color: "#f59e0b", label: "⭐ AI Pick" },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
                <span className="text-[10px] text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
