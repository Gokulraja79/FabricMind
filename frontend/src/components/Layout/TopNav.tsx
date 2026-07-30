import { Bell, Sun, Moon } from "lucide-react"
import { useState, useEffect } from "react"
import { useLocation } from "react-router-dom"

export default function TopNav() {
  const [isDark, setIsDark] = useState(true)
  const location = useLocation()

  // Format pathname into a readable title
  const title = location.pathname === "/" 
    ? "GarmentIQ Assistant" 
    : location.pathname.split("/").filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" / ")

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [isDark])

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-card/30 backdrop-blur-md">
      <div className="flex items-center gap-4 flex-1">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">{title || "GarmentIQ"}</h1>
      </div>
      
      <div className="flex items-center gap-4">
        {/* Theme Toggle */}
        <button
          onClick={() => setIsDark(!isDark)}
          className="p-2 text-muted-foreground hover:bg-secondary rounded-full transition-colors"
          aria-label="Toggle Dark Mode"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <button className="relative p-2 text-muted-foreground hover:bg-secondary rounded-full transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-destructive ring-2 ring-background"></span>
        </button>
      </div>
    </header>
  )
}

