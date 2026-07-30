import { Plus, MessageSquare, Settings, User, Shirt, ScanLine, DollarSign, Sparkles, GitCompare, GitBranch, MapPin, Factory } from "lucide-react"
import { useNavigate, useLocation } from "react-router-dom"

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="w-16 flex flex-col items-center py-6 border-r border-border bg-transparent h-full">
      {/* Top section: New Chat */}
      <div className="flex flex-col gap-6 mb-8 w-full items-center">
        <button 
          onClick={() => navigate("/")}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-secondary/80 hover:bg-secondary text-foreground transition-colors group relative"
        >
          <Plus className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            New Chat
          </span>
        </button>
      </div>

      {/* Middle section: Navigation */}
      <nav className="flex-1 flex flex-col gap-4 w-full items-center">
        <button 
          onClick={() => navigate("/")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Chat
          </span>
        </button>

        <button 
          onClick={() => navigate("/orchestrator")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/orchestrator") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <GitBranch className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Orchestrator AI
          </span>
        </button>



        <button 
          onClick={() => navigate("/fabric-recommendation")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/fabric-recommendation") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <Shirt className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Fabric Advisor
          </span>
        </button>

        <button 
          onClick={() => navigate("/fabric-agent")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/fabric-agent") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Fabric Agent
          </span>
        </button>

        <button 
          onClick={() => navigate("/fabric-comparison")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/fabric-comparison") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <GitCompare className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Fabric Compare
          </span>
        </button>

        <button 
          onClick={() => navigate("/defect-detection")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/defect-detection") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <ScanLine className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Defect Detector
          </span>
        </button>

        <button 
          onClick={() => navigate("/cost-estimation")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/cost-estimation") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <DollarSign className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Cost Estimator
          </span>
        </button>

        <button 
          onClick={() => navigate("/nearby-shops")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/nearby-shops") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Nearby Shops
          </span>
        </button>

        <button 
          onClick={() => navigate("/manufacturer-agent")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/manufacturer-agent") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <Factory className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Manufacturer Intel
          </span>
        </button>
      </nav>

      {/* Bottom section: Settings & Profile */}
      <div className="flex flex-col gap-4 w-full items-center mt-auto">
        <button 
          onClick={() => navigate("/settings")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors group relative ${
            isActive("/settings") ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Settings
          </span>
        </button>

        <button 
          className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors group relative"
        >
          <User className="w-5 h-5" />
          <span className="absolute left-14 bg-background border border-border text-foreground text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            Profile
          </span>
        </button>
      </div>
    </div>
  )
}

