'use client'

import React, { useEffect, useRef } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'

export interface TranscriptEntry {
  role: 'user' | 'agent'
  text: string
  timestamp: Date
}

interface TranscriptPanelProps {
  transcript: TranscriptEntry[]
  isActive: boolean
}

export default function TranscriptPanel({ transcript, isActive }: TranscriptPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcript])

  if (!isActive && transcript.length === 0) {
    return null
  }

  return (
    <div className="w-full max-w-lg mx-auto mt-8">
      <div className="border border-border rounded-sm bg-card">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">
            Live Transcript
          </h3>
        </div>
        <ScrollArea className="h-64 px-4 py-3">
          {transcript.length === 0 && isActive && (
            <p className="text-sm text-muted-foreground text-center py-8">
              Start speaking... your conversation will appear here.
            </p>
          )}
          <div className="space-y-3">
            {Array.isArray(transcript) && transcript.map((entry, idx) => (
              <div
                key={idx}
                className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-sm text-sm leading-relaxed ${entry.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}
                >
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                    {entry.role === 'user' ? 'You' : 'Assistant'}
                  </span>
                  {entry.text}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
