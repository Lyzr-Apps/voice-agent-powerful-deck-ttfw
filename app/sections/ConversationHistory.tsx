'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { FiArrowLeft, FiSearch, FiTrash2, FiClock, FiMessageSquare } from 'react-icons/fi'

export interface ConversationSession {
  id: string
  date: string
  duration: number
  transcript: { role: 'user' | 'agent'; text: string; timestamp: string }[]
}

interface ConversationHistoryProps {
  sessions: ConversationSession[]
  onBack: () => void
  onDelete: (id: string) => void
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

export default function ConversationHistory({ sessions, onBack, onDelete }: ConversationHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filteredSessions = Array.isArray(sessions)
    ? sessions.filter((session) => {
        if (!searchQuery.trim()) return true
        const query = searchQuery.toLowerCase()
        return Array.isArray(session?.transcript) && session.transcript.some(
          (entry) => entry?.text?.toLowerCase()?.includes(query)
        )
      })
    : []

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-muted-foreground hover:text-foreground"
          >
            <FiArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h2 className="text-lg font-semibold tracking-wide">Conversation History</h2>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Sessions */}
        {filteredSessions.length === 0 ? (
          <div className="text-center py-16">
            <FiMessageSquare className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-muted-foreground text-sm">
              {searchQuery ? 'No conversations match your search.' : 'No conversation history yet.'}
            </p>
            <p className="text-muted-foreground/60 text-xs mt-1">
              {searchQuery ? 'Try a different search term.' : 'Start a voice conversation to see it here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSessions.map((session) => {
              const isExpanded = expandedId === session.id
              const previewText = Array.isArray(session?.transcript) && session.transcript.length > 0
                ? session.transcript[0]?.text?.slice(0, 100) ?? ''
                : 'Empty conversation'
              const messageCount = Array.isArray(session?.transcript) ? session.transcript.length : 0

              return (
                <Card
                  key={session.id}
                  className="bg-card border-border cursor-pointer transition-colors hover:border-foreground/20"
                  onClick={() => setExpandedId(isExpanded ? null : session.id)}
                >
                  <CardHeader className="pb-2 px-4 pt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-sm font-medium text-foreground">
                          {new Date(session.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] font-normal">
                          <FiClock className="w-3 h-3 mr-1" />
                          {formatDuration(session.duration)}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-normal">
                          {messageCount} msgs
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            onDelete(session.id)
                          }}
                        >
                          <FiTrash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    {!isExpanded && (
                      <p className="text-xs text-muted-foreground truncate">
                        {previewText}{previewText.length >= 100 ? '...' : ''}
                      </p>
                    )}
                    {isExpanded && (
                      <ScrollArea className="max-h-64 mt-2">
                        <div className="space-y-2">
                          {Array.isArray(session?.transcript) && session.transcript.map((entry, idx) => (
                            <div
                              key={idx}
                              className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[80%] px-3 py-2 rounded-sm text-xs leading-relaxed ${entry.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}
                              >
                                <span className="block text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">
                                  {entry.role === 'user' ? 'You' : 'Assistant'}
                                </span>
                                {entry.text}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
