'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { FiMic, FiMicOff, FiPhone, FiPhoneOff, FiClock, FiActivity } from 'react-icons/fi'
import VoiceOrb from './sections/VoiceOrb'
import type { VoiceStatus } from './sections/VoiceOrb'
import TranscriptPanel from './sections/TranscriptPanel'
import type { TranscriptEntry } from './sections/TranscriptPanel'
import ConversationHistory from './sections/ConversationHistory'
import type { ConversationSession } from './sections/ConversationHistory'

const AGENT_ID = '69a53dfea7fbf6e11e247c94'
const STORAGE_KEY = 'voice_assistant_history'

// --- ErrorBoundary ---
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
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Sample data ---
const SAMPLE_TRANSCRIPT: TranscriptEntry[] = [
  { role: 'agent', text: 'Hello! I am your voice assistant. How can I help you today?', timestamp: new Date(2026, 2, 2, 10, 0, 0) },
  { role: 'user', text: 'Can you tell me what the weather is like today?', timestamp: new Date(2026, 2, 2, 10, 0, 5) },
  { role: 'agent', text: 'I would be happy to help with weather information. Based on your location, it looks like a clear day with temperatures around 72 degrees Fahrenheit.', timestamp: new Date(2026, 2, 2, 10, 0, 12) },
  { role: 'user', text: 'Thanks! What about tomorrow?', timestamp: new Date(2026, 2, 2, 10, 0, 18) },
  { role: 'agent', text: 'Tomorrow is expected to be partly cloudy with a high of 68 degrees. There is a slight chance of rain in the afternoon.', timestamp: new Date(2026, 2, 2, 10, 0, 25) },
]

const SAMPLE_HISTORY: ConversationSession[] = [
  {
    id: 'sample-1',
    date: '2026-03-01T14:30:00.000Z',
    duration: 125,
    transcript: [
      { role: 'user', text: 'Tell me about the latest tech news.', timestamp: '2026-03-01T14:30:00.000Z' },
      { role: 'agent', text: 'Here are some recent highlights in technology: AI developments continue to advance, with new models showing improved reasoning capabilities.', timestamp: '2026-03-01T14:30:10.000Z' },
    ],
  },
  {
    id: 'sample-2',
    date: '2026-02-28T09:15:00.000Z',
    duration: 84,
    transcript: [
      { role: 'user', text: 'Set a reminder for my meeting at 3 PM.', timestamp: '2026-02-28T09:15:00.000Z' },
      { role: 'agent', text: 'I have noted your meeting at 3 PM. I will remind you 15 minutes before.', timestamp: '2026-02-28T09:15:08.000Z' },
    ],
  },
  {
    id: 'sample-3',
    date: '2026-02-26T16:45:00.000Z',
    duration: 210,
    transcript: [
      { role: 'user', text: 'Help me draft an email to my team about the project update.', timestamp: '2026-02-26T16:45:00.000Z' },
      { role: 'agent', text: 'Sure! Here is a draft: Subject: Project Update. Dear Team, I wanted to share the latest progress on our project...', timestamp: '2026-02-26T16:45:12.000Z' },
    ],
  },
]

// --- Status helpers ---
function getStatusLabel(status: VoiceStatus): string {
  switch (status) {
    case 'idle': return 'Ready'
    case 'connecting': return 'Connecting...'
    case 'listening': return 'Listening...'
    case 'thinking': return 'Thinking...'
    case 'speaking': return 'Speaking...'
    case 'error': return 'Error'
    default: return 'Ready'
  }
}

function getStatusColor(status: VoiceStatus): string {
  switch (status) {
    case 'idle': return 'text-muted-foreground'
    case 'connecting': return 'text-muted-foreground'
    case 'listening': return 'text-foreground'
    case 'thinking': return 'text-muted-foreground'
    case 'speaking': return 'text-foreground'
    case 'error': return 'text-red-400'
    default: return 'text-muted-foreground'
  }
}

// --- Main Page ---
export default function Page() {
  const [status, setStatus] = useState<VoiceStatus>('idle')
  const [isActive, setIsActive] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<ConversationSession[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const [showSample, setShowSample] = useState(false)
  const [callStartTime, setCallStartTime] = useState<number>(0)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const sampleRateRef = useRef<number>(24000)
  const nextPlayTimeRef = useRef<number>(0)
  const silentGainRef = useRef<GainNode | null>(null)
  const isMutedRef = useRef(false)
  const isActiveRef = useRef(false)

  // Sync refs with state
  useEffect(() => { isMutedRef.current = isMuted }, [isMuted])
  useEffect(() => { isActiveRef.current = isActive }, [isActive])

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* ignore */ }
  }, [])

  const saveHistory = useCallback((sessions: ConversationSession[]) => {
    setHistory(sessions)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)) } catch { /* ignore */ }
  }, [])

  const stopConversation = useCallback(() => {
    processorRef.current?.disconnect()
    sourceNodeRef.current?.disconnect()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) wsRef.current.close()
    audioContextRef.current?.close().catch(() => {})
    wsRef.current = null
    audioContextRef.current = null
    streamRef.current = null
    processorRef.current = null
    sourceNodeRef.current = null
    silentGainRef.current = null
    setIsActive(false)
    setStatus('idle')
    nextPlayTimeRef.current = 0
  }, [])

  const saveCurrentSession = useCallback(() => {
    if (transcript.length === 0) return
    const duration = callStartTime > 0 ? Math.floor((Date.now() - callStartTime) / 1000) : 0
    const session: ConversationSession = {
      id: `session_${Date.now()}`,
      date: new Date().toISOString(),
      duration,
      transcript: transcript.map((e) => ({
        role: e.role,
        text: e.text,
        timestamp: e.timestamp.toISOString(),
      })),
    }
    saveHistory([session, ...history])
  }, [transcript, callStartTime, history, saveHistory])

  const handleStop = useCallback(() => {
    saveCurrentSession()
    stopConversation()
    setTranscript([])
    setErrorMsg('')
  }, [saveCurrentSession, stopConversation])

  const playAudioChunk = useCallback((base64Audio: string) => {
    if (!audioContextRef.current) return
    const ctx = audioContextRef.current
    const binaryStr = atob(base64Audio)
    const bytes = new Uint8Array(binaryStr.length)
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
    const pcm16 = new Int16Array(bytes.buffer)
    const float32 = new Float32Array(pcm16.length)
    for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768
    const buffer = ctx.createBuffer(1, float32.length, sampleRateRef.current)
    buffer.copyToChannel(float32, 0)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    const now = ctx.currentTime
    const startTime = Math.max(now, nextPlayTimeRef.current)
    nextPlayTimeRef.current = startTime + buffer.duration
    source.start(startTime)
    source.onended = () => {
      if (audioContextRef.current && nextPlayTimeRef.current <= audioContextRef.current.currentTime + 0.1) {
        setStatus('listening')
      }
    }
  }, [])

  const startConversation = useCallback(async () => {
    try {
      setErrorMsg('')
      setStatus('connecting')
      setTranscript([])

      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: AGENT_ID }),
      })
      if (!res.ok) throw new Error(`Session start failed: ${res.status}`)

      const data = await res.json()
      if (!data?.wsUrl) throw new Error('No WebSocket URL returned from server')

      sampleRateRef.current = data.audioConfig?.sampleRate || 24000

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioContext = new AudioContext({ sampleRate: sampleRateRef.current })
      audioContextRef.current = audioContext

      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)
      silentGainRef.current = silentGain

      const ws = new WebSocket(data.wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setStatus('listening')
        setIsActive(true)
        setCallStartTime(Date.now())

        const source = audioContext.createMediaStreamSource(stream)
        sourceNodeRef.current = source
        const processor = audioContext.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor

        processor.onaudioprocess = (e) => {
          if (isMutedRef.current) return
          if (ws.readyState !== WebSocket.OPEN) return
          const inputData = e.inputBuffer.getChannelData(0)
          const pcm16 = new Int16Array(inputData.length)
          for (let i = 0; i < inputData.length; i++) {
            pcm16[i] = Math.max(-32768, Math.min(32767, Math.round(inputData[i] * 32767)))
          }
          const uint8 = new Uint8Array(pcm16.buffer)
          let binary = ''
          for (let i = 0; i < uint8.length; i++) binary += String.fromCharCode(uint8[i])
          const base64 = btoa(binary)
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate: sampleRateRef.current }))
        }

        source.connect(processor)
        processor.connect(silentGain)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            setStatus('speaking')
            playAudioChunk(msg.audio)
          } else if (msg.type === 'transcript') {
            if (msg.role === 'user' && msg.text) {
              setTranscript((prev) => [...prev, { role: 'user', text: msg.text, timestamp: new Date() }])
            } else if ((msg.role === 'agent' || msg.role === 'assistant') && msg.text) {
              setTranscript((prev) => [...prev, { role: 'agent', text: msg.text, timestamp: new Date() }])
            }
            if (msg.done) setStatus('listening')
          } else if (msg.type === 'thinking') {
            setStatus('thinking')
          } else if (msg.type === 'clear') {
            // Agent cleared partial
          } else if (msg.type === 'error') {
            setStatus('error')
            setErrorMsg(msg.message || msg.error || 'An error occurred during the conversation.')
          }
        } catch { /* ignore */ }
      }

      ws.onerror = () => {
        setStatus('error')
        setErrorMsg('WebSocket connection error. Please try again.')
      }

      ws.onclose = () => {
        if (isActiveRef.current) stopConversation()
      }
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start conversation. Check your microphone permissions.')
    }
  }, [stopConversation, playAudioChunk])

  const handleDeleteSession = useCallback((id: string) => {
    const updated = history.filter((s) => s.id !== id)
    saveHistory(updated)
  }, [history, saveHistory])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      processorRef.current?.disconnect()
      sourceNodeRef.current?.disconnect()
      streamRef.current?.getTracks().forEach((t) => t.stop())
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) wsRef.current.close()
      audioContextRef.current?.close().catch(() => {})
    }
  }, [])

  const displayedTranscript = showSample && !isActive ? SAMPLE_TRANSCRIPT : transcript
  const displayedHistory = showSample ? SAMPLE_HISTORY : history

  if (showHistory) {
    return (
      <ErrorBoundary>
        <ConversationHistory
          sessions={displayedHistory}
          onBack={() => setShowHistory(false)}
          onDelete={handleDeleteSession}
        />
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h1 className="text-sm font-semibold tracking-widest uppercase text-foreground">
            Voice Assistant
          </h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} disabled={isActive} />
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowHistory(true)} className="text-muted-foreground hover:text-foreground text-xs">
              <FiClock className="w-3.5 h-3.5 mr-1.5" />
              History
            </Button>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
          {/* Status label */}
          <div className="mb-8">
            <span className={`text-xs font-medium tracking-widest uppercase ${getStatusColor(showSample && !isActive ? 'listening' : status)}`}>
              {showSample && !isActive ? 'Listening...' : getStatusLabel(status)}
            </span>
          </div>

          {/* Voice Orb */}
          <VoiceOrb status={showSample && !isActive ? 'listening' : status} />

          {/* Error message */}
          {errorMsg && status === 'error' && (
            <div className="mt-6 max-w-sm mx-auto text-center">
              <p className="text-xs text-red-400 mb-3">{errorMsg}</p>
              <Button variant="outline" size="sm" onClick={() => { setErrorMsg(''); setStatus('idle') }} className="text-xs">
                Dismiss
              </Button>
            </div>
          )}

          {/* Controls */}
          <div className="mt-10 flex items-center gap-4">
            {!isActive ? (
              <Button
                onClick={startConversation}
                disabled={status === 'connecting'}
                className="px-8 py-3 bg-foreground text-background hover:bg-foreground/90 rounded-sm font-medium tracking-wide text-sm transition-all"
              >
                <FiPhone className="w-4 h-4 mr-2" />
                {status === 'connecting' ? 'Connecting...' : 'Start Conversation'}
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsMuted(!isMuted)}
                  className={`rounded-sm border-border ${isMuted ? 'bg-accent text-accent-foreground' : ''}`}
                >
                  {isMuted ? <FiMicOff className="w-4 h-4" /> : <FiMic className="w-4 h-4" />}
                </Button>
                <Button
                  onClick={handleStop}
                  className="px-8 py-3 bg-red-900/60 text-red-100 hover:bg-red-900/80 rounded-sm font-medium tracking-wide text-sm transition-all border border-red-800/40"
                >
                  <FiPhoneOff className="w-4 h-4 mr-2" />
                  End Conversation
                </Button>
              </>
            )}
          </div>

          {/* Mute indicator */}
          {isActive && isMuted && (
            <p className="mt-3 text-[10px] uppercase tracking-widest text-muted-foreground">
              Microphone muted
            </p>
          )}

          {/* Idle hint */}
          {!isActive && !showSample && status === 'idle' && (
            <p className="mt-8 text-xs text-muted-foreground/60 max-w-xs text-center leading-relaxed">
              Press &quot;Start Conversation&quot; to begin speaking with the voice assistant. Make sure your microphone is enabled.
            </p>
          )}

          {/* Transcript Panel */}
          <TranscriptPanel
            transcript={displayedTranscript}
            isActive={isActive || (showSample && !isActive)}
          />
        </main>

        {/* Agent Info Footer */}
        <footer className="border-t border-border px-6 py-4">
          <div className="flex items-center justify-between max-w-lg mx-auto">
            <div className="flex items-center gap-2">
              <FiActivity className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground tracking-wider uppercase">
                Voice Assistant Agent
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
              <Badge variant="outline" className="text-[10px] font-normal border-border text-muted-foreground">
                {isActive ? 'Active' : 'Idle'}
              </Badge>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  )
}
