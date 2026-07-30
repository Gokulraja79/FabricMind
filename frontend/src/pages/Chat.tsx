import { useState, useRef, useEffect } from "react"
import { 
  Send, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  RefreshCw, 
  FileText, 
  Plus, 
  Image, 
  Mic, 
  User, 
  AlertCircle, 
  Sparkles,
  Info,
  ExternalLink
} from "lucide-react"
import ReactMarkdown from "react-markdown"
import { motion, AnimatePresence } from "framer-motion"
import { sendChatMessage, detectDefects, detectDefectsByFilename } from "@/lib/api"

interface Message {
  role: string
  content: string
  confidence?: number
  sources?: any[]
  retrieved_chunks?: string[]
  agentsInvoked?: string[]
  processingTime?: number
  isError?: boolean
  isDefectResult?: boolean
  defectInfo?: {
    filename: string
    has_defect: boolean
    defect_percentage: number
    grid: number[][]
    grid_w: number
    grid_h: number
    image_url: string
  }
}


export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [openDetails, setOpenDetails] = useState<Record<number, boolean>>({})
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const [sessionId] = useState(() => `session_${Date.now()}`)

  // Defect detection states
  const [showSamplesModal, setShowSamplesModal] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const sampleImages = [
    { name: "001-003.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-003.png", desc: "Cotton-Poly (Defected)" },
    { name: "001-025.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-025.png", desc: "Cotton-Poly (Defected)" },
    { name: "001-001.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/001/001-001.png", desc: "Cotton-Poly (Clean)" },
    { name: "002-129.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/002/002-129.png", desc: "Linen-Poly (Defected)" },
    { name: "003-010.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/003/003-010.png", desc: "Denim-Poly (Defected)" },
    { name: "006-015.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/006/006-015.png", desc: "Satin-Core (Defected)" },
    { name: "006-001.png", path: "http://127.0.0.1:8000/static/extracted/TFD Textile Dataset/006/006-001.png", desc: "Satin-Core (Clean)" }
  ]

  const handleSelectSample = async (sample: typeof sampleImages[0]) => {
    setShowSamplesModal(false)
    setMessages(prev => [...prev, { 
      role: "user", 
      content: `Analyze sample image ${sample.name} for fabric defects.` 
    }])
    setIsTyping(true)
    
    try {
      const response = await detectDefectsByFilename(sample.name)
      setMessages(prev => [...prev, {
        role: "system",
        content: response.has_defect 
          ? `**Defect detected!** ${response.defect_percentage}% of the fabric surface is affected. See details in the interactive grid overlay below.`
          : `**No defects detected.** The fabric surface appears to be clean.`,
        isDefectResult: true,
        defectInfo: {
          filename: sample.name,
          has_defect: response.has_defect,
          defect_percentage: response.defect_percentage,
          grid: response.grid,
          grid_w: response.grid_w,
          grid_h: response.grid_h,
          image_url: sample.path
        }
      }])
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: "system",
        content: err.message || "Failed to run defect detection on dataset image.",
        isError: true
      }])
    } finally {
      setIsTyping(false)
    }
  }

  const handleCustomUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    setShowSamplesModal(false)
    setMessages(prev => [...prev, { 
      role: "user", 
      content: `Upload custom fabric image: ${file.name} and run defect detection.` 
    }])
    setIsTyping(true)
    
    const localUrl = URL.createObjectURL(file)
    
    try {
      const response = await detectDefects(file)
      setMessages(prev => [...prev, {
        role: "system",
        content: response.has_defect 
          ? `**Defect detected!** ${response.defect_percentage}% of the fabric surface has anomalies. See details in the interactive grid overlay below.`
          : `**No defects detected.** The fabric surface appears to be clean according to statistical anomaly detection.`,
        isDefectResult: true,
        defectInfo: {
          filename: file.name,
          has_defect: response.has_defect,
          defect_percentage: response.defect_percentage,
          grid: response.grid,
          grid_w: response.grid_w,
          grid_h: response.grid_h,
          image_url: localUrl
        }
      }])
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: "system",
        content: err.message || "Failed to run defect detection on uploaded image.",
        isError: true
      }])
    } finally {
      setIsTyping(false)
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isTyping])

  const handleSend = async (customMsg?: string) => {
    const textToSend = (customMsg !== undefined ? customMsg : input).trim()
    if (!textToSend || isTyping) return
    
    if (customMsg === undefined) {
      setInput("")
    }

    setMessages(prev => [...prev, { role: "user", content: textToSend }])
    setIsTyping(true)
    
    try {
      const response = await sendChatMessage(textToSend, sessionId)
      
      let newSources: any[] = []
      if (response.metadata && response.metadata.length > 0) {
        const formattedSources = response.metadata.map((meta: any, idx: number) => ({
          title: meta.source || `Document ${idx + 1}`,
          type: (meta.source || "").split('.').pop()?.toUpperCase() || "DOC",
        }))
        newSources = Array.from(new Map(formattedSources.map((item: any) => [item.title, item])).values())
      }
      
      setMessages(prev => [...prev, { 
        role: "system", 
        content: response.answer,
        confidence: response.confidence_score,
        sources: newSources,
        retrieved_chunks: response.retrieved_chunks || [],
        agentsInvoked: response.agents_invoked || [],
        processingTime: response.processing_time
      }])

      
    } catch (error: any) {
      setMessages(prev => [...prev, { 
        role: "system", 
        content: error.message || "Failed to communicate with the AI agent. Please check your connection and try again.",
        isError: true
      }])
    } finally {
      setIsTyping(false)
    }
  }

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  const handleRetry = (index: number) => {
    // Find the last user message before this error
    const userMessages = messages.slice(0, index).filter(m => m.role === "user")
    if (userMessages.length > 0) {
      const lastUserMsg = userMessages[userMessages.length - 1].content
      handleSend(lastUserMsg)
    }
  }

  const toggleDetails = (index: number) => {
    setOpenDetails(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const isInitialState = messages.length === 0

  return (
    <div className="flex flex-col h-full w-full bg-transparent overflow-hidden relative items-center justify-between">
      
      {/* Top Bar (Only visible when chat has started) */}
      <AnimatePresence>
        {!isInitialState && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-4xl flex items-center justify-between p-4 bg-background/20 backdrop-blur-md z-10 border-b border-border/10 flex-shrink-0"
          >
            <h1 className="font-semibold text-lg text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500" />
              GarmentIQ Assistant
            </h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages Area */}
      {!isInitialState ? (
        <div className="flex-1 w-full max-w-4xl overflow-y-auto px-4 py-6 space-y-8 scrollbar-hide">
          {messages.map((msg, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              {msg.role === "system" && (
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold shadow-sm ${
                  msg.isError 
                    ? "bg-red-500/20 border border-red-500/30 text-red-400" 
                    : "bg-blue-600/20 border border-blue-500/30 text-blue-400"
                }`}>
                  {msg.isError ? "!" : "IQ"}
                </div>
              )}
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-secondary/80 flex-shrink-0 flex items-center justify-center text-foreground text-xs shadow-sm border border-border/40">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
              
              <div className={`flex flex-col gap-2 flex-1 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                {msg.role === "user" ? (
                  <div className="px-5 py-3 rounded-2xl bg-secondary/60 border border-border/40 text-foreground text-base max-w-[85%] shadow-sm">
                    {msg.content}
                  </div>
                ) : msg.isError ? (
                  /* Premium Error Card */
                  <div className="w-full max-w-2xl border border-red-500/30 bg-red-950/10 rounded-2xl p-4 flex flex-col gap-3 shadow-md">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-red-300 text-sm">System Connection Issue</h4>
                        <p className="text-red-200/80 text-sm leading-relaxed mt-1">{msg.content}</p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-1 border-t border-red-500/10 pt-3">
                      <button 
                        onClick={() => handleRetry(i)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-200 text-xs font-medium transition-colors border border-red-500/20"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Retry Request
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Premium Response Display */
                  <div className="text-foreground text-base leading-relaxed w-full">
                    <div className="prose prose-base dark:prose-invert max-w-none prose-p:leading-relaxed text-foreground/90">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>

                    {msg.isDefectResult && msg.defectInfo && (
                      <div className="mt-5 border border-border/30 rounded-2xl bg-secondary/20 overflow-hidden p-5 max-w-2xl shadow-md">
                        <div className="flex items-center justify-between mb-4 border-b border-border/10 pb-3">
                          <h4 className="font-semibold text-foreground text-sm flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-500 animate-pulse" />
                            Fabric Defect Analysis: <span className="text-blue-400 font-mono">{msg.defectInfo.filename}</span>
                          </h4>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            msg.defectInfo.has_defect
                              ? "bg-red-500/10 text-red-400 border border-red-500/25"
                              : "bg-green-500/10 text-green-400 border border-green-500/25"
                          }`}>
                            {msg.defectInfo.has_defect ? "Defect Detected" : "No Defect"}
                          </span>
                        </div>

                        {/* Interactive image and grid container */}
                        <div className="relative w-[256px] h-[256px] bg-secondary/40 border border-border/30 rounded-xl overflow-hidden shadow-inner mx-auto mb-4">
                          {/* Fabric Image */}
                          <img 
                            src={msg.defectInfo.image_url} 
                            alt="Fabric Surface" 
                            className="w-full h-full object-cover"
                          />
                          
                          {/* 16x16 Interactive Overlay Grid */}
                          <div 
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(16, minmax(0, 1fr))',
                              gridTemplateRows: 'repeat(16, minmax(0, 1fr))'
                            }}
                          >
                            {msg.defectInfo.grid.map((row, rIdx) => 
                              row.map((cell, cIdx) => (
                                <div 
                                  key={`${rIdx}-${cIdx}`}
                                  className={`border-[0.5px] border-black/10 transition-all ${
                                    cell === 1 
                                      ? "bg-red-600/40 border-red-600/60 shadow-[inset_0_0_2px_rgba(220,38,38,0.5)]" 
                                      : ""
                                  }`}
                                />
                              ))
                            )}
                          </div>
                        </div>

                        {/* Analysis Metrics */}
                        <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/10 pt-3">
                          <div className="p-2 bg-secondary/35 rounded-lg border border-border/20">
                            <span className="text-muted-foreground block mb-1">Defected Area</span>
                            <span className={`font-semibold text-sm ${msg.defectInfo.has_defect ? "text-red-400" : "text-green-400"}`}>
                              {msg.defectInfo.defect_percentage}%
                            </span>
                          </div>
                          <div className="p-2 bg-secondary/35 rounded-lg border border-border/20">
                            <span className="text-muted-foreground block mb-1">Grid Resolution</span>
                            <span className="font-semibold text-sm text-foreground">
                              {msg.defectInfo.grid_w} × {msg.defectInfo.grid_h} blocks
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Agent Metadata Block */}
                    {(msg.agentsInvoked && msg.agentsInvoked.length > 0) && (
                      <div className="mt-4 mb-2 p-3 bg-secondary/10 border border-border/20 rounded-xl space-y-2 max-w-2xl">
                        <div className="grid grid-cols-3 gap-2 text-xxs font-semibold uppercase tracking-wider text-muted-foreground">
                          <div>Agent Used</div>
                          <div>Confidence</div>
                          <div>Processing Time</div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs font-medium text-foreground">
                          <div className="capitalize text-blue-400 font-semibold">
                            {msg.agentsInvoked[0].replace(/_/g, " ")}
                          </div>
                          <div className="text-emerald-400 font-bold">
                            {msg.confidence !== undefined ? `${Math.round(msg.confidence * 100)}%` : "N/A"}
                          </div>
                          <div className="text-amber-400 font-mono">
                            {msg.processingTime !== undefined ? `${msg.processingTime}s` : "0.0s"}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Source Documents */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4">
                        <span className="text-xs font-medium text-muted-foreground block mb-2">Sources referenced:</span>
                        <div className="flex flex-wrap gap-2">
                          {msg.sources.map((src, idx) => (
                            <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-secondary/40 border border-border/50 rounded-full text-xs font-medium text-muted-foreground hover:bg-secondary/60 cursor-pointer transition-colors shadow-sm">
                              <FileText className="w-3.5 h-3.5 text-blue-400" />
                              <span className="truncate max-w-[180px]">{src.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Expandable Details Drawer */}
                    {msg.confidence !== undefined && (
                      <div className="mt-5 border border-border/40 rounded-xl bg-secondary/20 overflow-hidden max-w-2xl shadow-sm">
                        <button 
                          onClick={() => toggleDetails(i)}
                          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-muted-foreground hover:bg-secondary/40 hover:text-foreground transition-colors"
                        >
                          <span className="flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5 text-blue-400" />
                            {openDetails[i] ? "Hide Answer Details" : "Show Answer Details"}
                          </span>
                          {openDetails[i] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        {openDetails[i] && (
                          <div className="px-4 pb-4 pt-2 border-t border-border/30 space-y-4 bg-secondary/10">
                            {/* Confidence Score Visualizer */}
                            <div>
                              <div className="flex justify-between items-center text-xs font-medium mb-1.5">
                                <span className="text-muted-foreground">Retrieval Confidence Score</span>
                                <span className={msg.confidence >= 0.7 ? "text-green-400" : "text-amber-400"}>
                                  {(msg.confidence * 100).toFixed(0)}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    msg.confidence >= 0.7 ? "bg-green-500" : "bg-amber-500"
                                  }`}
                                  style={{ width: `${msg.confidence * 100}%` }}
                                />
                              </div>
                            </div>

                            {/* Retrieved Chunks Preview */}
                            {msg.retrieved_chunks && msg.retrieved_chunks.length > 0 && (
                              <div className="space-y-2">
                                <span className="text-xs font-medium text-muted-foreground block">Retrieved Knowledge Passages:</span>
                                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
                                  {msg.retrieved_chunks.map((chunk, cIdx) => (
                                    <div key={cIdx} className="p-2.5 bg-background/50 border border-border/30 rounded-lg text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap">
                                      {chunk}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions Bar */}
                    <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground border-t border-border/10 pt-3 max-w-2xl">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500/80" /> Verified Match
                      </span>
                      <button 
                        onClick={() => handleCopy(msg.content, i)}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" /> 
                        {copiedIndex === i ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4"
            >
               <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex-shrink-0 flex items-center justify-center text-blue-400 text-xs font-bold shadow-sm">
                  IQ
                </div>
                <div className="flex items-center gap-1.5 h-8">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:0.4s]"></span>
                </div>
            </motion.div>
          )}
          <div ref={bottomRef} className="h-4" />
        </div>
      ) : (
        /* Brand Initial State */
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl px-4 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-xl shadow-blue-500/10 mb-8 border border-blue-400/20">
              <Sparkles className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-foreground tracking-tight bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground bg-clip-text">
              GarmentIQ
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-md mb-10 leading-relaxed">
              Explore capabilities, quality standards, and technical documentation with cognitive RAG.
            </p>
          </motion.div>
        </div>
      )}

      {/* Input Box Container (Normal flow, styled elegantly) */}
      <div className={`w-full flex flex-col items-center pb-6 px-4 flex-shrink-0 ${
        isInitialState 
          ? "bg-transparent" 
          : "bg-background/80 backdrop-blur-xl border-t border-border/40 pt-4"
      }`}>
        <div className="w-full max-w-3xl flex flex-col items-center">
          <div className={`w-full relative flex flex-col bg-secondary/30 border border-border/50 shadow-lg focus-within:ring-1 focus-within:ring-border/80 focus-within:bg-secondary/40 transition-all ${
            isInitialState ? "rounded-[32px] p-2" : "rounded-2xl"
          }`}>
            {isInitialState ? (
              // Pill Input for Initial State
              <div className="flex items-center w-full min-h-[56px] px-2 gap-2">
                <button 
                  onClick={() => setShowSamplesModal(true)}
                  className="p-3 text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors rounded-full"
                  title="Fabric Defect Detection"
                >
                  <Image className="w-5 h-5" />
                </button>
                <input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if(e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
                  }}
                  placeholder="Ask GarmentIQ about materials, capabilities..."
                  className="flex-1 bg-transparent border-none focus:outline-none text-foreground placeholder-muted-foreground text-base h-full px-2"
                />
                <button className="p-3 text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors rounded-full">
                  <Mic className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isTyping}
                  className={`p-3 rounded-full transition-all ${
                    input.trim() && !isTyping 
                      ? "bg-blue-600 text-white shadow-md hover:bg-blue-700 scale-100" 
                      : "bg-transparent text-muted-foreground scale-95"
                  }`}
                >
                  <Send className="w-5 h-5 ml-0.5" />
                </button>
              </div>
            ) : (
              // Full Feature Input for Active Chat
              <>
                <textarea 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if(e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
                  }}
                  placeholder="Ask GarmentIQ..."
                  className="w-full max-h-[200px] min-h-[56px] bg-transparent border-none resize-none focus:outline-none py-4 px-4 text-foreground placeholder-muted-foreground scrollbar-hide text-base leading-relaxed"
                  rows={1}
                />
                <div className="flex items-center justify-between px-3 pb-3">
                  <div className="flex items-center gap-1">
                    <button className="p-2 text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors rounded-xl">
                      <Plus className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setShowSamplesModal(true)}
                      className="p-2 text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors rounded-xl"
                      title="Fabric Defect Detection"
                    >
                      <Image className="w-5 h-5" />
                    </button>
                  </div>
                  <button 
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isTyping}
                    className={`p-2.5 rounded-xl transition-all ${
                      input.trim() && !isTyping 
                        ? "bg-blue-600 text-white hover:bg-blue-700 shadow-md" 
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </>
            )}
          </div>
          
          <div className="mt-4 text-center text-xs text-muted-foreground/75 font-medium flex items-center gap-1">
            GarmentIQ can make mistakes. Verify critical specs.
          </div>
        </div>
      </div>

      {/* Fabric Samples Picker Modal */}
      {showSamplesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-border/40 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl p-6 relative">
            <button 
              onClick={() => setShowSamplesModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors p-1.5 hover:bg-secondary/40 rounded-full"
            >
              <Plus className="w-5 h-5 rotate-45" />
            </button>

            <h3 className="text-lg font-semibold text-foreground mb-1 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500" />
              Fabric Quality & Defect Detection
            </h3>
            <p className="text-xs text-muted-foreground mb-5">
              Select a sample fabric image from the dataset or upload your own to visualize defect segmentation.
            </p>

            {/* Hidden native input */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleCustomUpload} 
              className="hidden" 
              accept="image/*" 
            />

            {/* Custom Upload Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full mb-6 py-3 px-4 rounded-xl border border-dashed border-blue-500/30 hover:border-blue-500/50 bg-blue-500/5 hover:bg-blue-500/10 text-blue-400 font-medium text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Image className="w-4 h-4" />
              Upload Fabric Image from Computer
            </button>

            <span className="text-xs font-semibold text-muted-foreground block mb-3">TFD Dataset Samples</span>
            
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
              {sampleImages.map((sample, idx) => (
                <div 
                  key={idx}
                  onClick={() => handleSelectSample(sample)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-secondary/20 hover:bg-secondary/40 border border-border/10 cursor-pointer transition-colors"
                >
                  <img 
                    src={sample.path} 
                    alt={sample.name} 
                    className="w-12 h-12 rounded-lg object-cover bg-secondary/50 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-semibold text-foreground block truncate">{sample.name}</span>
                    <span className="text-xs text-muted-foreground block">{sample.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
