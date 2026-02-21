'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  Phone, PhoneOff, Mic, MicOff, Users, Calendar, Mail, BarChart3,
  Clock, MapPin, DollarSign, Star, Search,
  ChevronRight, Activity, Loader2, CheckCircle2, XCircle,
  AlertCircle, User, Building2, Timer, TrendingUp, Eye, Pause,
  Play, Send, X, ChevronLeft
} from 'lucide-react'

// ── Agent IDs ──
const VOICE_AGENT_ID = '69996f143f15947a386b5bda'
const NURTURE_AGENT_ID = '69996f3af4d61186679a9371'
const APPOINTMENT_AGENT_ID = '69996f3af4d61186679a9373'

// ── TypeScript Interfaces ──
interface Lead {
  id: string
  caller_name: string
  phone_number: string
  lead_score: number
  lead_category: 'Bad' | 'Good' | 'Great'
  property_type: string
  location_preference: string
  budget_range: string
  timeline: string
  motivation_level: string
  key_notes: string
  recommended_action: string
  transcript: string
  call_date: string
  call_duration: string
  status: 'Pending Action' | 'Nurture Active' | 'Appointment Set' | 'Transferred'
}

interface NurtureEmail {
  week_number: number
  email_subject: string
  email_body: string
  send_status: string
  sent_at?: string
}

interface NurtureCampaign {
  id: string
  lead_id: string
  lead_name: string
  recipient_email: string
  current_week: number
  emails_sent: number
  status: 'Active' | 'Paused' | 'Completed' | 'Converted'
  emails: NurtureEmail[]
  started_at: string
}

interface Appointment {
  id: string
  lead_id: string
  lead_name: string
  lead_score: number
  lead_category: string
  appointment_date: string
  appointment_time: string
  agent_assigned: string
  meeting_type: string
  urgency_level: string
  property_interest: string
  preparation_notes: string
  confirmation_status: string
  calendar_event_id: string
}

interface TranscriptEntry {
  role: string
  text: string
  timestamp: string
}

// ── Sample Data ──
const SAMPLE_LEADS: Lead[] = [
  {
    id: 'lead-001',
    caller_name: 'Margaret Thornton',
    phone_number: '(415) 555-0142',
    lead_score: 92,
    lead_category: 'Great',
    property_type: 'Single Family Home',
    location_preference: 'Pacific Heights, San Francisco',
    budget_range: '$1.8M - $2.5M',
    timeline: 'Within 30 days',
    motivation_level: 'Very High',
    key_notes: 'Pre-approved for $2.2M. Currently renting, lease expires next month. Wants 4BR with garden.',
    recommended_action: 'Immediate warm transfer to senior agent. High urgency buyer.',
    transcript: 'Agent: Good morning, thank you for calling LeadFlow Real Estate. My name is your AI assistant. How can I help you today?\n\nMargaret: Hi, I am looking for a single family home in Pacific Heights. We need at least four bedrooms.\n\nAgent: That sounds wonderful. Pacific Heights is a beautiful neighborhood. Can you tell me about your timeline? When are you looking to move?\n\nMargaret: As soon as possible, really. Our lease is up next month and we are pre-approved already.\n\nAgent: Excellent! And what is your budget range for this purchase?\n\nMargaret: We are approved for 2.2 million, but ideally we would like to stay around 1.8 to 2 million.\n\nAgent: Perfect. Based on everything you have shared, you are clearly a very motivated buyer with strong financial readiness. I would love to connect you with one of our senior agents who specializes in Pacific Heights. Would that work for you?',
    call_date: '2025-02-21',
    call_duration: '4:32',
    status: 'Transferred'
  },
  {
    id: 'lead-002',
    caller_name: 'David Chen',
    phone_number: '(510) 555-0198',
    lead_score: 74,
    lead_category: 'Good',
    property_type: 'Condominium',
    location_preference: 'Downtown Oakland',
    budget_range: '$650K - $850K',
    timeline: '2-3 months',
    motivation_level: 'High',
    key_notes: 'First-time buyer. Working with lender on pre-approval. Wants modern amenities and parking.',
    recommended_action: 'Schedule appointment with buyer specialist within the week.',
    transcript: 'Agent: Welcome to LeadFlow Real Estate. How may I assist you today?\n\nDavid: Hi, I am interested in buying a condo in downtown Oakland.\n\nAgent: Great choice! The Oakland market has some excellent options. Are you a first-time buyer?\n\nDavid: Yes, this would be my first home purchase.\n\nAgent: Wonderful milestone. What is your target budget for this condo?\n\nDavid: I am looking at around 650 to 850 thousand. Still working on my pre-approval.\n\nAgent: Understood. And when are you hoping to make this purchase?\n\nDavid: Probably in the next couple of months. I want to take my time and find the right place.',
    call_date: '2025-02-21',
    call_duration: '3:47',
    status: 'Appointment Set'
  },
  {
    id: 'lead-003',
    caller_name: 'Sarah Williams',
    phone_number: '(925) 555-0267',
    lead_score: 35,
    lead_category: 'Bad',
    property_type: 'Townhouse',
    location_preference: 'Walnut Creek',
    budget_range: '$400K - $500K',
    timeline: '6-12 months',
    motivation_level: 'Low',
    key_notes: 'Just browsing. No pre-approval. Exploring different neighborhoods. Mentioned possible job relocation.',
    recommended_action: 'Add to 4-week nurture email sequence. Follow up monthly.',
    transcript: 'Agent: Hello and welcome to LeadFlow Real Estate. How can I help you today?\n\nSarah: Oh hi, I am just kind of looking around. Not really sure what I want yet.\n\nAgent: No problem at all! Are you thinking about buying or renting?\n\nSarah: Maybe buying eventually. It depends on whether I end up staying in the area.\n\nAgent: I see. Do you have a general area you are interested in?\n\nSarah: Walnut Creek seems nice. But I might get transferred to Portland, so I am not sure about timing.',
    call_date: '2025-02-20',
    call_duration: '2:15',
    status: 'Nurture Active'
  },
  {
    id: 'lead-004',
    caller_name: 'Robert Patel',
    phone_number: '(408) 555-0334',
    lead_score: 81,
    lead_category: 'Good',
    property_type: 'Investment Property',
    location_preference: 'San Jose, South Bay',
    budget_range: '$900K - $1.2M',
    timeline: '1-2 months',
    motivation_level: 'High',
    key_notes: 'Experienced investor, owns 3 rental properties. Looking for multi-unit near transit. Cash offer likely.',
    recommended_action: 'Book appointment with investment specialist.',
    transcript: 'Agent: Thank you for calling LeadFlow Real Estate. How can I assist you?\n\nRobert: Hi, I am looking at investment properties in San Jose.\n\nAgent: Excellent. Are you an experienced investor?\n\nRobert: Yes, I have three rental properties currently. I am looking for a multi-unit near transit lines.\n\nAgent: That is great experience. What is your budget for this investment?\n\nRobert: Between 900K and 1.2 million. Likely a cash offer if the numbers work.',
    call_date: '2025-02-21',
    call_duration: '3:12',
    status: 'Pending Action'
  },
  {
    id: 'lead-005',
    caller_name: 'Jennifer Lopez',
    phone_number: '(650) 555-0421',
    lead_score: 28,
    lead_category: 'Bad',
    property_type: 'Apartment',
    location_preference: 'Palo Alto',
    budget_range: 'Under $500K',
    timeline: 'Not sure',
    motivation_level: 'Very Low',
    key_notes: 'Student looking for future options. No current buying power. Interested in market education.',
    recommended_action: 'Add to long-term nurture sequence with educational content.',
    transcript: 'Agent: Welcome to LeadFlow Real Estate. How may I help you today?\n\nJennifer: Hi, I am a graduate student and just want to know what my options might be someday.\n\nAgent: Of course! It is never too early to learn about the market. What area are you interested in?\n\nJennifer: Palo Alto, but I know it is expensive. I do not have much budget yet.',
    call_date: '2025-02-19',
    call_duration: '1:45',
    status: 'Pending Action'
  }
]

const SAMPLE_CAMPAIGNS: NurtureCampaign[] = [
  {
    id: 'camp-001',
    lead_id: 'lead-003',
    lead_name: 'Sarah Williams',
    recipient_email: 'sarah.williams@email.com',
    current_week: 2,
    emails_sent: 2,
    status: 'Active',
    emails: [
      { week_number: 1, email_subject: 'Great Chatting With You About Walnut Creek Homes', email_body: 'Hi Sarah, it was wonderful speaking with you today. Walnut Creek has some beautiful townhouse options that might interest you once you are ready to take the next step. In the meantime, I wanted to share some resources about the area that I think you will find helpful.', send_status: 'delivered', sent_at: '2025-02-14' },
      { week_number: 2, email_subject: 'Walnut Creek Market Update - New Listings This Week', email_body: 'Hi Sarah, I wanted to share some exciting new listings in the Walnut Creek area that match your interests. The market has been moving well this month and there are some great opportunities in the townhouse segment.', send_status: 'delivered', sent_at: '2025-02-21' },
      { week_number: 3, email_subject: 'Townhouse Living: Your Complete Guide', email_body: '', send_status: 'scheduled' },
      { week_number: 4, email_subject: 'Exclusive Open House Invitation - Walnut Creek', email_body: '', send_status: 'scheduled' }
    ],
    started_at: '2025-02-14'
  }
]

const SAMPLE_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-001',
    lead_id: 'lead-002',
    lead_name: 'David Chen',
    lead_score: 74,
    lead_category: 'Good',
    appointment_date: '2025-02-25',
    appointment_time: '10:00 AM',
    agent_assigned: 'James Morrison',
    meeting_type: 'In-Person',
    urgency_level: 'Normal',
    property_interest: 'Condominium in Downtown Oakland',
    preparation_notes: 'First-time buyer. Needs guidance on the buying process. Interested in modern amenities, parking essential. Budget 650K-850K.',
    confirmation_status: 'Confirmed',
    calendar_event_id: 'evt-abc123'
  }
]

// ── Markdown Renderer ──
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ── Score Badge ──
function ScoreBadge({ category, score }: { category: string; score: number }) {
  const colorMap: Record<string, string> = {
    'Great': 'bg-emerald-100 text-emerald-800 border-emerald-300',
    'Good': 'bg-amber-100 text-amber-800 border-amber-300',
    'Bad': 'bg-red-100 text-red-800 border-red-300'
  }
  const cls = colorMap[category] ?? 'bg-gray-100 text-gray-800 border-gray-300'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cls}`}>
      <Star className="w-3 h-3" />
      {score} - {category}
    </span>
  )
}

// ── Status Badge ──
function StatusBadge({ status }: { status: string }) {
  const colorMap: Record<string, string> = {
    'Pending Action': 'bg-yellow-100 text-yellow-800 border-yellow-300',
    'Nurture Active': 'bg-blue-100 text-blue-800 border-blue-300',
    'Appointment Set': 'bg-green-100 text-green-800 border-green-300',
    'Transferred': 'bg-purple-100 text-purple-800 border-purple-300'
  }
  const cls = colorMap[status] ?? 'bg-gray-100 text-gray-800 border-gray-300'
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${cls}`}>{status}</span>
}

// ── Call Step Indicator ──
function CallStepIndicator({ currentStep }: { currentStep: number }) {
  const steps = ['Greeting', 'Discovery', 'Qualification', 'Routing']
  return (
    <div className="flex items-center gap-1 flex-wrap justify-center">
      {steps.map((step, i) => (
        <React.Fragment key={step}>
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${i <= currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            {i < currentStep ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 flex items-center justify-center text-[10px]">{i + 1}</span>}
            {step}
          </div>
          {i < steps.length - 1 && <ChevronRight className={`w-4 h-4 flex-shrink-0 ${i < currentStep ? 'text-primary' : 'text-muted-foreground'}`} />}
        </React.Fragment>
      ))}
    </div>
  )
}

// ── Inline Notification ──
function InlineNotification({ type, message, onDismiss }: { type: 'success' | 'error' | 'info'; message: string; onDismiss?: () => void }) {
  const styles: Record<string, string> = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  }
  const icons: Record<string, React.ReactNode> = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />,
    error: <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />,
    info: <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />
  }
  return (
    <div className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm ${styles[type] ?? ''}`}>
      {icons[type] ?? null}
      <span className="flex-1">{message}</span>
      {onDismiss && <button onClick={onDismiss} className="hover:opacity-70"><X className="w-4 h-4" /></button>}
    </div>
  )
}

// ── ErrorBoundary ──
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Main Page ──
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'call' | 'leads' | 'nurture' | 'appointments'>('dashboard')
  const [showSampleData, setShowSampleData] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [leads, setLeads] = useState<Lead[]>([])
  const [campaigns, setCampaigns] = useState<NurtureCampaign[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  // Voice call state
  const [isCallActive, setIsCallActive] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const [callStep, setCallStep] = useState(0)
  const [liveTranscript, setLiveTranscript] = useState<TranscriptEntry[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const playbackContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const nextPlayTimeRef = useRef(0)
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement | null>(null)
  const sampleRateRef = useRef(24000)

  // Nurture form state
  const [nurtureFormOpen, setNurtureFormOpen] = useState(false)
  const [nurtureForm, setNurtureForm] = useState({ recipient_email: '', lead_name: '', call_summary: '', interests: '', week_number: '1' })
  const [nurtureLoading, setNurtureLoading] = useState(false)

  // Appointment form state
  const [appointmentFormOpen, setAppointmentFormOpen] = useState(false)
  const [appointmentForm, setAppointmentForm] = useState({ preferred_date: '', preferred_time: '', agent_name: '', meeting_type: 'In-Person', urgency: false, lead_name: '', lead_score: 0, lead_category: '', property_interest: '', notes: '' })
  const [appointmentLoading, setAppointmentLoading] = useState(false)

  // Load sample data
  useEffect(() => {
    if (showSampleData) {
      setLeads(SAMPLE_LEADS)
      setCampaigns(SAMPLE_CAMPAIGNS)
      setAppointments(SAMPLE_APPOINTMENTS)
    } else {
      setLeads([])
      setCampaigns([])
      setAppointments([])
    }
  }, [showSampleData])

  // Call timer
  useEffect(() => {
    if (isCallActive) {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1)
      }, 1000)
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current)
        callTimerRef.current = null
      }
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current)
    }
  }, [isCallActive])

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [liveTranscript])

  // Sync muted ref
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  const formatCallTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  // ── Voice Agent: Start Call ──
  const startCall = useCallback(async () => {
    setIsConnecting(true)
    setActiveAgentId(VOICE_AGENT_ID)
    setLiveTranscript([])
    setCallStep(0)
    setCallDuration(0)
    setIsThinking(false)
    nextPlayTimeRef.current = 0

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID })
      })

      if (!res.ok) {
        throw new Error('Session start failed: ' + res.status)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = sampleRate

      if (!wsUrl) throw new Error('No WebSocket URL received')

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = async () => {
        try {
          const audioContext = new AudioContext({ sampleRate })
          audioContextRef.current = audioContext

          const playbackContext = new AudioContext({ sampleRate })
          playbackContextRef.current = playbackContext

          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          streamRef.current = stream

          const source = audioContext.createMediaStreamSource(stream)
          const processor = audioContext.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          const silentGain = audioContext.createGain()
          silentGain.gain.value = 0
          silentGain.connect(audioContext.destination)
          source.connect(processor)
          processor.connect(silentGain)

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return
            if (ws.readyState !== WebSocket.OPEN) return
            const pcmData = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(pcmData.length)
            for (let i = 0; i < pcmData.length; i++) {
              pcm16[i] = Math.max(-32768, Math.min(32767, Math.floor(pcmData[i] * 32768)))
            }
            const bytes = new Uint8Array(pcm16.buffer)
            let binary = ''
            for (let i = 0; i < bytes.length; i++) {
              binary += String.fromCharCode(bytes[i])
            }
            const base64 = btoa(binary)
            ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate: sampleRateRef.current }))
          }

          setIsCallActive(true)
          setIsConnecting(false)
        } catch (micErr) {
          setNotification({ type: 'error', message: 'Microphone access denied. Please allow microphone access and try again.' })
          setIsConnecting(false)
          ws.close()
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i)
            }
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768
            }
            const pCtx = playbackContextRef.current
            if (pCtx) {
              const buffer = pCtx.createBuffer(1, float32.length, sampleRateRef.current)
              buffer.getChannelData(0).set(float32)
              const sourceNode = pCtx.createBufferSource()
              sourceNode.buffer = buffer
              sourceNode.connect(pCtx.destination)
              const now = pCtx.currentTime
              const startTime = Math.max(now, nextPlayTimeRef.current)
              sourceNode.start(startTime)
              nextPlayTimeRef.current = startTime + buffer.duration
            }
          } else if (msg.type === 'transcript') {
            const role = msg.role === 'user' ? 'Caller' : 'AI Agent'
            const text = msg.text ?? ''
            if (text.trim()) {
              setLiveTranscript(prev => [...prev, { role, text, timestamp: '' }])
              const lower = text.toLowerCase()
              if (lower.includes('hello') || lower.includes('welcome') || lower.includes('good morning') || lower.includes('good afternoon')) {
                setCallStep(prev => Math.max(prev, 0))
              }
              if (lower.includes('looking for') || lower.includes('interested in') || lower.includes('property') || lower.includes('budget')) {
                setCallStep(prev => Math.max(prev, 1))
              }
              if (lower.includes('timeline') || lower.includes('pre-approved') || lower.includes('score') || lower.includes('qualify')) {
                setCallStep(prev => Math.max(prev, 2))
              }
              if (lower.includes('transfer') || lower.includes('connect you') || lower.includes('appointment') || lower.includes('specialist')) {
                setCallStep(prev => Math.max(prev, 3))
              }
            }
          } else if (msg.type === 'thinking') {
            setIsThinking(true)
          } else if (msg.type === 'clear') {
            setIsThinking(false)
          } else if (msg.type === 'error') {
            setNotification({ type: 'error', message: msg.message ?? 'Voice session error' })
          }
        } catch {
          // ignore parse errors from ws
        }
      }

      ws.onerror = () => {
        setNotification({ type: 'error', message: 'Voice connection error. Please try again.' })
        setIsConnecting(false)
      }

      ws.onclose = () => {
        setIsCallActive(false)
        setIsConnecting(false)
        setActiveAgentId(null)
        nextPlayTimeRef.current = 0
      }
    } catch (err) {
      setNotification({ type: 'error', message: err instanceof Error ? err.message : 'Failed to start voice session' })
      setIsConnecting(false)
      setActiveAgentId(null)
    }
  }, [])

  // ── Voice Agent: End Call ──
  const endCall = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    if (playbackContextRef.current) {
      playbackContextRef.current.close()
      playbackContextRef.current = null
    }
    nextPlayTimeRef.current = 0
    setIsCallActive(false)
    setIsConnecting(false)
    setActiveAgentId(null)
    setIsThinking(false)
  }, [])

  // ── Nurture Agent Submit ──
  const handleNurtureSubmit = async () => {
    if (!nurtureForm.recipient_email || !nurtureForm.lead_name) {
      setNotification({ type: 'error', message: 'Please fill in all required fields.' })
      return
    }
    setNurtureLoading(true)
    setActiveAgentId(NURTURE_AGENT_ID)
    try {
      const message = `Send a nurture email to ${nurtureForm.recipient_email} for lead ${nurtureForm.lead_name}. Call summary: ${nurtureForm.call_summary}. Property interests: ${nurtureForm.interests}. This is week ${nurtureForm.week_number} of the nurture sequence.`
      const result = await callAIAgent(message, NURTURE_AGENT_ID)
      if (result.success) {
        const agentData = result?.response?.result
        const newEmail: NurtureEmail = {
          week_number: agentData?.week_number ?? parseInt(nurtureForm.week_number),
          email_subject: agentData?.email_subject ?? 'Nurture Email',
          email_body: agentData?.email_body ?? '',
          send_status: agentData?.send_status ?? 'sent',
          sent_at: new Date().toISOString().split('T')[0]
        }
        const existingIdx = campaigns.findIndex(c => c.lead_name === nurtureForm.lead_name)
        if (existingIdx >= 0) {
          setCampaigns(prev => prev.map((c, idx) => idx === existingIdx ? { ...c, emails: [...c.emails, newEmail], emails_sent: c.emails_sent + 1, current_week: newEmail.week_number } : c))
        } else {
          const newCampaign: NurtureCampaign = {
            id: 'camp-' + String(Date.now()),
            lead_id: selectedLead?.id ?? '',
            lead_name: nurtureForm.lead_name,
            recipient_email: nurtureForm.recipient_email,
            current_week: newEmail.week_number,
            emails_sent: 1,
            status: 'Active',
            emails: [newEmail],
            started_at: new Date().toISOString().split('T')[0]
          }
          setCampaigns(prev => [...prev, newCampaign])
        }
        if (selectedLead) {
          setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, status: 'Nurture Active' as const } : l))
          setSelectedLead(prev => prev ? { ...prev, status: 'Nurture Active' as const } : prev)
        }
        setNotification({ type: 'success', message: 'Nurture email sent to ' + nurtureForm.recipient_email + ' successfully.' })
        setNurtureFormOpen(false)
        setNurtureForm({ recipient_email: '', lead_name: '', call_summary: '', interests: '', week_number: '1' })
      } else {
        setNotification({ type: 'error', message: result?.error ?? 'Failed to send nurture email.' })
      }
    } catch (err) {
      setNotification({ type: 'error', message: err instanceof Error ? err.message : 'Failed to send nurture email.' })
    } finally {
      setNurtureLoading(false)
      setActiveAgentId(null)
    }
  }

  // ── Appointment Agent Submit ──
  const handleAppointmentSubmit = async () => {
    if (!appointmentForm.preferred_date || !appointmentForm.preferred_time || !appointmentForm.agent_name) {
      setNotification({ type: 'error', message: 'Please fill in all required fields.' })
      return
    }
    setAppointmentLoading(true)
    setActiveAgentId(APPOINTMENT_AGENT_ID)
    try {
      const message = `Book an appointment for lead ${appointmentForm.lead_name} (score: ${appointmentForm.lead_score}, category: ${appointmentForm.lead_category}). Preferred date: ${appointmentForm.preferred_date}, time: ${appointmentForm.preferred_time}. Assign to agent: ${appointmentForm.agent_name}. Meeting type: ${appointmentForm.meeting_type}. Urgency: ${appointmentForm.urgency ? 'High - Great Lead' : 'Normal'}. Property interest: ${appointmentForm.property_interest}. Notes: ${appointmentForm.notes}`
      const result = await callAIAgent(message, APPOINTMENT_AGENT_ID)
      if (result.success) {
        const agentData = result?.response?.result
        const newAppointment: Appointment = {
          id: 'apt-' + String(Date.now()),
          lead_id: selectedLead?.id ?? '',
          lead_name: agentData?.lead_name ?? appointmentForm.lead_name,
          lead_score: agentData?.lead_score ?? appointmentForm.lead_score,
          lead_category: agentData?.urgency_level === 'High' ? 'Great' : appointmentForm.lead_category,
          appointment_date: agentData?.appointment_date ?? appointmentForm.preferred_date,
          appointment_time: agentData?.appointment_time ?? appointmentForm.preferred_time,
          agent_assigned: agentData?.agent_assigned ?? appointmentForm.agent_name,
          meeting_type: agentData?.meeting_type ?? appointmentForm.meeting_type,
          urgency_level: agentData?.urgency_level ?? (appointmentForm.urgency ? 'High' : 'Normal'),
          property_interest: agentData?.property_interest ?? appointmentForm.property_interest,
          preparation_notes: agentData?.preparation_notes ?? appointmentForm.notes,
          confirmation_status: agentData?.confirmation_status ?? 'Pending',
          calendar_event_id: agentData?.calendar_event_id ?? ''
        }
        setAppointments(prev => [...prev, newAppointment])
        if (selectedLead) {
          setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, status: 'Appointment Set' as const } : l))
          setSelectedLead(prev => prev ? { ...prev, status: 'Appointment Set' as const } : prev)
        }
        setNotification({ type: 'success', message: 'Appointment booked for ' + appointmentForm.preferred_date + ' at ' + appointmentForm.preferred_time + '.' })
        setAppointmentFormOpen(false)
        setAppointmentForm({ preferred_date: '', preferred_time: '', agent_name: '', meeting_type: 'In-Person', urgency: false, lead_name: '', lead_score: 0, lead_category: '', property_interest: '', notes: '' })
      } else {
        setNotification({ type: 'error', message: result?.error ?? 'Failed to book appointment.' })
      }
    } catch (err) {
      setNotification({ type: 'error', message: err instanceof Error ? err.message : 'Failed to book appointment.' })
    } finally {
      setAppointmentLoading(false)
      setActiveAgentId(null)
    }
  }

  const openNurtureForm = (lead: Lead) => {
    setNurtureForm({
      recipient_email: '',
      lead_name: lead.caller_name,
      call_summary: lead.key_notes,
      interests: lead.property_type + ' in ' + lead.location_preference + ', Budget: ' + lead.budget_range,
      week_number: '1'
    })
    setNurtureFormOpen(true)
  }

  const openAppointmentForm = (lead: Lead, urgent: boolean) => {
    setAppointmentForm({
      preferred_date: '',
      preferred_time: '',
      agent_name: '',
      meeting_type: 'In-Person',
      urgency: urgent,
      lead_name: lead.caller_name,
      lead_score: lead.lead_score,
      lead_category: lead.lead_category,
      property_interest: lead.property_type + ' in ' + lead.location_preference,
      notes: lead.key_notes
    })
    setAppointmentFormOpen(true)
  }

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.caller_name.toLowerCase().includes(searchQuery.toLowerCase()) || lead.phone_number.includes(searchQuery)
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter
    const matchesCategory = categoryFilter === 'all' || lead.lead_category === categoryFilter
    return matchesSearch && matchesStatus && matchesCategory
  })

  const totalCallsToday = leads.filter(l => l.call_date === '2025-02-21').length
  const avgScore = leads.length > 0 ? Math.round(leads.reduce((sum, l) => sum + l.lead_score, 0) / leads.length) : 0
  const appointmentsBooked = appointments.length
  const nurtureActiveCount = campaigns.filter(c => c.status === 'Active').length

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: BarChart3 },
    { id: 'call' as const, label: 'Active Call', icon: Phone },
    { id: 'leads' as const, label: 'Leads', icon: Users },
    { id: 'nurture' as const, label: 'Nurture Campaigns', icon: Mail },
    { id: 'appointments' as const, label: 'Appointments', icon: Calendar },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className="w-64 bg-card border-r border-border/30 flex flex-col flex-shrink-0 min-h-screen">
          <div className="p-6 border-b border-border/20">
            <h1 className="font-serif text-xl font-semibold tracking-wide text-foreground">LeadFlow</h1>
            <p className="text-[10px] text-muted-foreground mt-1 tracking-widest uppercase font-medium">Real Estate AI Receptionist</p>
          </div>

          <nav className="flex-1 py-4">
            {navItems.map(item => {
              const Icon = item.icon
              const isActiveNav = activeScreen === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveScreen(item.id); setSelectedLead(null) }}
                  className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-all duration-200 ${isActiveNav ? 'bg-primary/10 text-primary border-r-2 border-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                  {item.id === 'call' && isCallActive && (
                    <span className="ml-auto w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  )}
                </button>
              )
            })}
          </nav>

          <div className="p-4 border-t border-border/20">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3 font-medium">Agent Status</p>
            <div className="space-y-2.5">
              {[
                { id: VOICE_AGENT_ID, name: 'Voice Receptionist', purpose: 'Inbound calls' },
                { id: NURTURE_AGENT_ID, name: 'Nurture Sequence', purpose: 'Email drip' },
                { id: APPOINTMENT_AGENT_ID, name: 'Appointment Booking', purpose: 'Calendar' },
              ].map(agent => (
                <div key={agent.id} className="flex items-center gap-2 text-xs">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
                  <div className="min-w-0">
                    <p className={`truncate ${activeAgentId === agent.id ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{agent.name}</p>
                    <p className="text-[10px] text-muted-foreground/60">{agent.purpose}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <header className="h-14 bg-card border-b border-border/30 flex items-center justify-between px-6 flex-shrink-0">
            <h2 className="font-serif text-lg font-semibold tracking-wide">
              {activeScreen === 'dashboard' && 'Dashboard'}
              {activeScreen === 'call' && 'Active Call Monitor'}
              {activeScreen === 'leads' && (selectedLead ? selectedLead.caller_name : 'Leads')}
              {activeScreen === 'nurture' && 'Nurture Campaigns'}
              {activeScreen === 'appointments' && 'Appointments'}
            </h2>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
          </header>

          {notification && (
            <div className="px-6 pt-3 flex-shrink-0">
              <InlineNotification type={notification.type} message={notification.message} onDismiss={() => setNotification(null)} />
            </div>
          )}

          <ScrollArea className="flex-1">
            <div className="p-6" style={{ lineHeight: '1.65', letterSpacing: '0.01em' }}>

              {/* ═══════ DASHBOARD ═══════ */}
              {activeScreen === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Calls Today', value: totalCallsToday, icon: Phone, iconBg: 'bg-primary/10', iconColor: 'text-primary' },
                      { label: 'Avg Score', value: avgScore, icon: TrendingUp, iconBg: 'bg-amber-100', iconColor: 'text-amber-700' },
                      { label: 'Appointments', value: appointmentsBooked, icon: Calendar, iconBg: 'bg-emerald-100', iconColor: 'text-emerald-700' },
                      { label: 'Nurture Active', value: nurtureActiveCount, icon: Mail, iconBg: 'bg-blue-100', iconColor: 'text-blue-700' },
                    ].map(stat => {
                      const StatIcon = stat.icon
                      return (
                        <Card key={stat.label} className="shadow-sm">
                          <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">{stat.label}</p>
                                <p className="text-3xl font-serif font-semibold mt-1">{stat.value}</p>
                              </div>
                              <div className={`w-10 h-10 rounded-lg ${stat.iconBg} flex items-center justify-center`}>
                                <StatIcon className={`w-5 h-5 ${stat.iconColor}`} />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>

                  <Card className="shadow-sm">
                    <CardContent className="py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input placeholder="Search leads..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
                        </div>
                        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Score" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Scores</SelectItem>
                            <SelectItem value="Great">Great</SelectItem>
                            <SelectItem value="Good">Good</SelectItem>
                            <SelectItem value="Bad">Bad</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="Pending Action">Pending Action</SelectItem>
                            <SelectItem value="Nurture Active">Nurture Active</SelectItem>
                            <SelectItem value="Appointment Set">Appointment Set</SelectItem>
                            <SelectItem value="Transferred">Transferred</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-serif text-base">Recent Leads</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {filteredLeads.length === 0 ? (
                        <div className="text-center py-12">
                          <Phone className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No calls today yet -- your AI receptionist is standing by</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-border/30">
                                <th className="text-left py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Caller</th>
                                <th className="text-left py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Score</th>
                                <th className="text-left py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Date</th>
                                <th className="text-left py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Duration</th>
                                <th className="text-left py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Status</th>
                                <th className="text-right py-3 px-3 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredLeads.map(lead => (
                                <tr key={lead.id} className="border-b border-border/10 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => { setSelectedLead(lead); setActiveScreen('leads') }}>
                                  <td className="py-3 px-3">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                        <User className="w-4 h-4 text-primary" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium">{lead.caller_name}</p>
                                        <p className="text-xs text-muted-foreground">{lead.phone_number}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3"><ScoreBadge category={lead.lead_category} score={lead.lead_score} /></td>
                                  <td className="py-3 px-3 text-sm text-muted-foreground">{lead.call_date}</td>
                                  <td className="py-3 px-3 text-sm text-muted-foreground">{lead.call_duration}</td>
                                  <td className="py-3 px-3"><StatusBadge status={lead.status} /></td>
                                  <td className="py-3 px-3 text-right">
                                    <Button variant="ghost" size="sm" className="text-primary hover:text-primary">
                                      <Eye className="w-4 h-4 mr-1" /> View
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* ═══════ LEAD DETAIL ═══════ */}
              {activeScreen === 'leads' && selectedLead && (
                <div className="space-y-6">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedLead(null)} className="text-muted-foreground mb-2">
                    <ChevronLeft className="w-4 h-4 mr-1" /> Back to Leads
                  </Button>

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    <div className="lg:col-span-3 space-y-4">
                      <Card className="shadow-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="font-serif text-base">Call Transcript</CardTitle>
                          <CardDescription className="text-xs">{selectedLead.call_date} -- Duration: {selectedLead.call_duration}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[500px] pr-3">
                            <div className="space-y-4">
                              {selectedLead.transcript.split('\n\n').map((block, i) => {
                                const isAgentMsg = block.startsWith('Agent:')
                                const text = block.replace(/^(Agent|[A-Za-z]+):\s*/, '').trim()
                                const speaker = block.match(/^([A-Za-z]+):/)?.[1] ?? 'Unknown'
                                let stepLabel = ''
                                const lower = text.toLowerCase()
                                if (lower.includes('welcome') || lower.includes('good morning') || lower.includes('how can i help') || lower.includes('how can i assist')) stepLabel = 'Greeting'
                                else if (lower.includes('looking for') || lower.includes('interested in') || lower.includes('bedroom') || lower.includes('first-time') || lower.includes('first home')) stepLabel = 'Discovery'
                                else if (lower.includes('timeline') || lower.includes('budget') || lower.includes('pre-approved') || lower.includes('approved') || lower.includes('when are you')) stepLabel = 'Qualification'
                                else if (lower.includes('connect you') || lower.includes('senior agent') || lower.includes('appointment') || lower.includes('specialist')) stepLabel = 'Routing'

                                return (
                                  <div key={i} className={`flex gap-3 ${isAgentMsg ? '' : 'flex-row-reverse'}`}>
                                    <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-medium ${isAgentMsg ? 'bg-primary/10 text-primary' : 'bg-emerald-100 text-emerald-700'}`}>
                                      {isAgentMsg ? 'AI' : speaker.charAt(0)}
                                    </div>
                                    <div className={`flex-1 max-w-[80%] ${isAgentMsg ? '' : 'text-right'}`}>
                                      <div className={`flex items-center gap-2 mb-1 ${isAgentMsg ? '' : 'justify-end'}`}>
                                        <span className="text-xs font-medium text-muted-foreground">{speaker}</span>
                                        {stepLabel && <Badge variant="outline" className="text-[10px] px-1.5 py-0">{stepLabel}</Badge>}
                                      </div>
                                      <div className={`rounded-lg px-3.5 py-2.5 text-sm inline-block text-left ${isAgentMsg ? 'bg-card border border-border/30' : 'bg-primary/5 border border-primary/10'}`}>
                                        {text}
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="lg:col-span-2 space-y-4">
                      <Card className="shadow-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="font-serif text-base">Lead Score</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center mb-4">
                            <div className="relative inline-flex items-center justify-center w-24 h-24">
                              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                                <circle cx="50" cy="50" r="40" fill="none" stroke={selectedLead.lead_category === 'Great' ? '#059669' : selectedLead.lead_category === 'Good' ? '#d97706' : '#dc2626'} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${selectedLead.lead_score * 2.51} 251`} />
                              </svg>
                              <span className="absolute text-2xl font-serif font-semibold">{selectedLead.lead_score}</span>
                            </div>
                            <div className="mt-2">
                              <ScoreBadge category={selectedLead.lead_category} score={selectedLead.lead_score} />
                            </div>
                          </div>
                          <Separator className="my-4" />
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Timeline</span>
                              <span className="font-medium">{selectedLead.timeline}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Motivation</span>
                              <span className="font-medium">{selectedLead.motivation_level}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="shadow-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="font-serif text-base">Caller Info</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center gap-2.5 text-sm"><User className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.caller_name}</span></div>
                          <div className="flex items-center gap-2.5 text-sm"><Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.phone_number}</span></div>
                          <div className="flex items-center gap-2.5 text-sm"><Building2 className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.property_type}</span></div>
                          <div className="flex items-center gap-2.5 text-sm"><MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.location_preference}</span></div>
                          <div className="flex items-center gap-2.5 text-sm"><DollarSign className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.budget_range}</span></div>
                          <div className="flex items-center gap-2.5 text-sm"><Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{selectedLead.timeline}</span></div>
                        </CardContent>
                      </Card>

                      <Card className="shadow-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="font-serif text-base">Key Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground leading-relaxed">{selectedLead.key_notes}</p>
                          <Separator className="my-3" />
                          <p className="text-sm"><strong className="text-foreground">Recommended:</strong> <span className="text-muted-foreground">{selectedLead.recommended_action}</span></p>
                        </CardContent>
                      </Card>

                      <Card className="shadow-sm border-primary/20">
                        <CardHeader className="pb-3">
                          <CardTitle className="font-serif text-base">Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <StatusBadge status={selectedLead.status} />
                          {selectedLead.lead_category === 'Bad' && (
                            <Button onClick={() => openNurtureForm(selectedLead)} className="w-full" variant="outline">
                              <Mail className="w-4 h-4 mr-2" /> Start Nurture Sequence
                            </Button>
                          )}
                          {selectedLead.lead_category === 'Good' && (
                            <Button onClick={() => openAppointmentForm(selectedLead, false)} className="w-full">
                              <Calendar className="w-4 h-4 mr-2" /> Book Appointment
                            </Button>
                          )}
                          {selectedLead.lead_category === 'Great' && (
                            <>
                              <Button onClick={() => openAppointmentForm(selectedLead, true)} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white">
                                <Calendar className="w-4 h-4 mr-2" /> Book Urgent Appointment
                              </Button>
                              {selectedLead.status === 'Transferred' && (
                                <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                                  Warm transfer completed during call
                                </div>
                              )}
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════ LEADS LIST ═══════ */}
              {activeScreen === 'leads' && !selectedLead && (
                <div className="space-y-6">
                  <Card className="shadow-sm">
                    <CardContent className="py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input placeholder="Search leads..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
                        </div>
                        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Score" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Scores</SelectItem>
                            <SelectItem value="Great">Great</SelectItem>
                            <SelectItem value="Good">Good</SelectItem>
                            <SelectItem value="Bad">Bad</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="Pending Action">Pending Action</SelectItem>
                            <SelectItem value="Nurture Active">Nurture Active</SelectItem>
                            <SelectItem value="Appointment Set">Appointment Set</SelectItem>
                            <SelectItem value="Transferred">Transferred</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>

                  {filteredLeads.length === 0 ? (
                    <Card className="shadow-sm">
                      <CardContent className="py-12">
                        <div className="text-center">
                          <Users className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No leads match your filters</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredLeads.map(lead => (
                        <Card key={lead.id} className="shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedLead(lead)}>
                          <CardContent className="pt-5">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                  <User className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{lead.caller_name}</p>
                                  <p className="text-xs text-muted-foreground">{lead.phone_number}</p>
                                </div>
                              </div>
                              <ScoreBadge category={lead.lead_category} score={lead.lead_score} />
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
                              <div className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{lead.property_type}</span></div>
                              <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{lead.location_preference}</span></div>
                              <div className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{lead.budget_range}</span></div>
                              <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{lead.timeline}</span></div>
                            </div>
                            <div className="flex items-center justify-between">
                              <StatusBadge status={lead.status} />
                              <span className="text-xs text-muted-foreground">{lead.call_date}</span>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ═══════ NURTURE CAMPAIGNS ═══════ */}
              {activeScreen === 'nurture' && (
                <div className="space-y-6">
                  {campaigns.length === 0 ? (
                    <Card className="shadow-sm">
                      <CardContent className="py-12">
                        <div className="text-center">
                          <Mail className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No active nurture campaigns.</p>
                          <p className="text-xs text-muted-foreground mt-1">Start a nurture sequence from a lead detail page.</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    campaigns.map(campaign => (
                      <Card key={campaign.id} className="shadow-sm">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="font-serif text-base">{campaign.lead_name}</CardTitle>
                              <CardDescription className="text-xs mt-1">{campaign.recipient_email} -- Started {campaign.started_at}</CardDescription>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={campaign.status === 'Active' ? 'default' : 'secondary'} className="text-xs">{campaign.status}</Badge>
                              {campaign.status === 'Active' && (
                                <Button variant="ghost" size="sm" onClick={() => setCampaigns(prev => prev.map(c => c.id === campaign.id ? { ...c, status: 'Paused' as const } : c))}>
                                  <Pause className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              {campaign.status === 'Paused' && (
                                <Button variant="ghost" size="sm" onClick={() => setCampaigns(prev => prev.map(c => c.id === campaign.id ? { ...c, status: 'Active' as const } : c))}>
                                  <Play className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="mb-4">
                            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                              <span>Week {campaign.current_week} of 4</span>
                              <span>{campaign.emails_sent} emails sent</span>
                            </div>
                            <Progress value={(campaign.current_week / 4) * 100} className="h-2" />
                          </div>
                          <div className="space-y-3">
                            {Array.isArray(campaign.emails) && campaign.emails.map((email, i) => (
                              <div key={i} className={`flex gap-3 ${email.send_status === 'scheduled' ? 'opacity-50' : ''}`}>
                                <div className="flex flex-col items-center">
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 ${email.send_status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : email.send_status === 'sent' ? 'bg-blue-100 text-blue-700' : 'bg-muted text-muted-foreground'}`}>
                                    {email.send_status === 'delivered' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span>{email.week_number}</span>}
                                  </div>
                                  {i < campaign.emails.length - 1 && <div className="w-px flex-1 bg-border/50 mt-1 min-h-[16px]" />}
                                </div>
                                <div className="flex-1 pb-3">
                                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                    <span className="text-sm font-medium">Week {email.week_number}</span>
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{email.send_status}</Badge>
                                    {email.sent_at && <span className="text-xs text-muted-foreground">{email.sent_at}</span>}
                                  </div>
                                  <p className="text-sm text-foreground font-medium">{email.email_subject}</p>
                                  {email.email_body && (
                                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{email.email_body}</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              )}

              {/* ═══════ APPOINTMENTS ═══════ */}
              {activeScreen === 'appointments' && (
                <div className="space-y-6">
                  {appointments.length === 0 ? (
                    <Card className="shadow-sm">
                      <CardContent className="py-12">
                        <div className="text-center">
                          <Calendar className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No appointments booked yet.</p>
                          <p className="text-xs text-muted-foreground mt-1">Book appointments from a Good or Great lead detail page.</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {appointments.map(apt => (
                        <Card key={apt.id} className={`shadow-sm ${apt.urgency_level === 'High' ? 'border-emerald-300 ring-1 ring-emerald-200' : ''}`}>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <CardTitle className="font-serif text-base">{apt.lead_name}</CardTitle>
                              <div className="flex items-center gap-2">
                                <ScoreBadge category={apt.lead_category} score={apt.lead_score} />
                                {apt.urgency_level === 'High' && <Badge className="bg-red-100 text-red-700 border-red-300 text-[10px]">Urgent</Badge>}
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{apt.appointment_date}</span></div>
                              <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{apt.appointment_time}</span></div>
                              <div className="flex items-center gap-2"><User className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{apt.agent_assigned}</span></div>
                              <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground flex-shrink-0" /><span>{apt.meeting_type}</span></div>
                            </div>
                            <Separator />
                            <div>
                              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mb-1">Property Interest</p>
                              <p className="text-sm">{apt.property_interest}</p>
                            </div>
                            {apt.preparation_notes && (
                              <div>
                                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mb-1">Preparation Notes</p>
                                <p className="text-sm text-muted-foreground">{apt.preparation_notes}</p>
                              </div>
                            )}
                            <div className="flex items-center justify-between">
                              <Badge variant={apt.confirmation_status === 'Confirmed' ? 'default' : 'secondary'} className="text-xs">{apt.confirmation_status}</Badge>
                              {apt.calendar_event_id && <span className="text-[10px] text-muted-foreground">Event: {apt.calendar_event_id}</span>}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ═══════ ACTIVE CALL MONITOR ═══════ */}
              {activeScreen === 'call' && (
                <div className="space-y-6">
                  <Card className="shadow-sm">
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center text-center">
                        {!isCallActive && !isConnecting && (
                          <>
                            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                              <Phone className="w-8 h-8 text-primary" />
                            </div>
                            <h3 className="font-serif text-lg font-semibold mb-1">Voice AI Receptionist</h3>
                            <p className="text-sm text-muted-foreground mb-6 max-w-md">Start a live call session with the AI receptionist. It will greet callers, qualify leads, and route them appropriately.</p>
                            <Button onClick={startCall} size="lg" className="px-8">
                              <Phone className="w-4 h-4 mr-2" /> Start Call
                            </Button>
                          </>
                        )}

                        {isConnecting && (
                          <>
                            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                              <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            </div>
                            <h3 className="font-serif text-lg font-semibold mb-1">Connecting...</h3>
                            <p className="text-sm text-muted-foreground">Establishing voice session</p>
                          </>
                        )}

                        {isCallActive && (
                          <div className="w-full">
                            <div className="flex items-center justify-center gap-6 mb-6">
                              <div className="flex items-center gap-2">
                                <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
                                <span className="text-sm font-medium text-emerald-700">Live Call</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Timer className="w-4 h-4" />
                                {formatCallTime(callDuration)}
                              </div>
                            </div>

                            <div className="flex justify-center mb-6">
                              <CallStepIndicator currentStep={callStep} />
                            </div>

                            <div className="flex items-center justify-center gap-4">
                              <Button variant={isMuted ? 'destructive' : 'outline'} size="lg" onClick={() => setIsMuted(!isMuted)} className="rounded-full w-14 h-14 p-0">
                                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                              </Button>
                              <Button variant="destructive" size="lg" onClick={endCall} className="rounded-full w-14 h-14 p-0">
                                <PhoneOff className="w-5 h-5" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {isCallActive && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2">
                        <Card className="shadow-sm">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="font-serif text-base">Live Transcript</CardTitle>
                              {isThinking && (
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  AI is thinking...
                                </div>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent>
                            <ScrollArea className="h-[400px] pr-3">
                              {liveTranscript.length === 0 ? (
                                <div className="text-center py-12">
                                  <Mic className="w-8 h-8 mx-auto text-muted-foreground/30 mb-3" />
                                  <p className="text-sm text-muted-foreground">Waiting for conversation to begin...</p>
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  {liveTranscript.map((entry, i) => (
                                    <div key={i} className={`flex gap-2.5 ${entry.role === 'Caller' ? 'flex-row-reverse' : ''}`}>
                                      <div className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-medium ${entry.role === 'AI Agent' ? 'bg-primary/10 text-primary' : 'bg-emerald-100 text-emerald-700'}`}>
                                        {entry.role === 'AI Agent' ? 'AI' : 'C'}
                                      </div>
                                      <div className={`max-w-[75%] ${entry.role === 'Caller' ? 'text-right' : ''}`}>
                                        <p className="text-[10px] text-muted-foreground mb-0.5">{entry.role}</p>
                                        <div className={`rounded-lg px-3 py-2 text-sm inline-block text-left ${entry.role === 'AI Agent' ? 'bg-card border border-border/30' : 'bg-primary/5 border border-primary/10'}`}>
                                          {entry.text}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                  <div ref={transcriptEndRef} />
                                </div>
                              )}
                            </ScrollArea>
                          </CardContent>
                        </Card>
                      </div>

                      <div className="space-y-4">
                        <Card className="shadow-sm">
                          <CardHeader className="pb-3">
                            <CardTitle className="font-serif text-base">Call Info</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="text-center">
                              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                                <User className="w-7 h-7 text-primary" />
                              </div>
                              <p className="text-sm font-medium">Incoming Caller</p>
                              <p className="text-xs text-muted-foreground">Session active</p>
                            </div>
                            <Separator />
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-muted-foreground">Duration</span><span className="font-medium">{formatCallTime(callDuration)}</span></div>
                              <div className="flex justify-between"><span className="text-muted-foreground">Current Step</span><span className="font-medium">{['Greeting', 'Discovery', 'Qualification', 'Routing'][callStep] ?? 'Greeting'}</span></div>
                              <div className="flex justify-between"><span className="text-muted-foreground">Mic Status</span><span className={`font-medium ${isMuted ? 'text-red-600' : 'text-emerald-600'}`}>{isMuted ? 'Muted' : 'Active'}</span></div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="shadow-sm">
                          <CardHeader className="pb-3">
                            <CardTitle className="font-serif text-base">Lead Score</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-center">
                              <p className="text-3xl font-serif font-semibold text-muted-foreground/50">--</p>
                              <p className="text-xs text-muted-foreground mt-1">Score updates after call</p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          </ScrollArea>
        </main>

        {/* ── Nurture Form Dialog ── */}
        <Dialog open={nurtureFormOpen} onOpenChange={setNurtureFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="font-serif">Start Nurture Sequence</DialogTitle>
              <DialogDescription>Send a personalized nurture email to this lead via Gmail.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="nurture-email">Recipient Email *</Label>
                <Input id="nurture-email" type="email" placeholder="lead@example.com" value={nurtureForm.recipient_email} onChange={e => setNurtureForm(prev => ({ ...prev, recipient_email: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="nurture-name">Lead Name</Label>
                <Input id="nurture-name" value={nurtureForm.lead_name} onChange={e => setNurtureForm(prev => ({ ...prev, lead_name: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="nurture-summary">Call Summary</Label>
                <Textarea id="nurture-summary" rows={3} value={nurtureForm.call_summary} onChange={e => setNurtureForm(prev => ({ ...prev, call_summary: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="nurture-interests">Property Interests</Label>
                <Input id="nurture-interests" value={nurtureForm.interests} onChange={e => setNurtureForm(prev => ({ ...prev, interests: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="nurture-week">Week Number</Label>
                <Select value={nurtureForm.week_number} onValueChange={v => setNurtureForm(prev => ({ ...prev, week_number: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Week 1</SelectItem>
                    <SelectItem value="2">Week 2</SelectItem>
                    <SelectItem value="3">Week 3</SelectItem>
                    <SelectItem value="4">Week 4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleNurtureSubmit} disabled={nurtureLoading || !nurtureForm.recipient_email || !nurtureForm.lead_name} className="w-full">
                {nurtureLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : <><Send className="w-4 h-4 mr-2" /> Send Nurture Email</>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Appointment Form Dialog ── */}
        <Dialog open={appointmentFormOpen} onOpenChange={setAppointmentFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="font-serif">{appointmentForm.urgency ? 'Book Urgent Appointment' : 'Book Appointment'}</DialogTitle>
              <DialogDescription>Schedule a meeting via Google Calendar for {appointmentForm.lead_name}.{appointmentForm.urgency ? ' This is a high-priority Great lead.' : ''}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              {appointmentForm.urgency && (
                <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  High urgency -- Great lead requiring priority scheduling
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="apt-date">Preferred Date *</Label>
                  <Input id="apt-date" type="date" value={appointmentForm.preferred_date} onChange={e => setAppointmentForm(prev => ({ ...prev, preferred_date: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="apt-time">Preferred Time *</Label>
                  <Input id="apt-time" type="time" value={appointmentForm.preferred_time} onChange={e => setAppointmentForm(prev => ({ ...prev, preferred_time: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label htmlFor="apt-agent">Assign to Agent *</Label>
                <Select value={appointmentForm.agent_name} onValueChange={v => setAppointmentForm(prev => ({ ...prev, agent_name: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select agent" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="James Morrison">James Morrison</SelectItem>
                    <SelectItem value="Sarah Kim">Sarah Kim</SelectItem>
                    <SelectItem value="Michael Torres">Michael Torres</SelectItem>
                    <SelectItem value="Emily Chen">Emily Chen</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="apt-type">Meeting Type</Label>
                <Select value={appointmentForm.meeting_type} onValueChange={v => setAppointmentForm(prev => ({ ...prev, meeting_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In-Person">In-Person</SelectItem>
                    <SelectItem value="Virtual">Virtual</SelectItem>
                    <SelectItem value="Phone">Phone</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="apt-interest">Property Interest</Label>
                <Input id="apt-interest" value={appointmentForm.property_interest} onChange={e => setAppointmentForm(prev => ({ ...prev, property_interest: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="apt-notes">Additional Notes</Label>
                <Textarea id="apt-notes" rows={3} value={appointmentForm.notes} onChange={e => setAppointmentForm(prev => ({ ...prev, notes: e.target.value }))} />
              </div>
              <Button onClick={handleAppointmentSubmit} disabled={appointmentLoading || !appointmentForm.preferred_date || !appointmentForm.preferred_time || !appointmentForm.agent_name} className="w-full">
                {appointmentLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Booking...</> : <><Calendar className="w-4 h-4 mr-2" /> Book Appointment</>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
