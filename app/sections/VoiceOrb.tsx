'use client'

import React from 'react'

export type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error'

interface VoiceOrbProps {
  status: VoiceStatus
}

export default function VoiceOrb({ status }: VoiceOrbProps) {
  const isActive = status === 'listening' || status === 'thinking' || status === 'speaking'
  const isConnecting = status === 'connecting'

  const orbBaseClasses = 'relative w-48 h-48 rounded-full flex items-center justify-center transition-all duration-700'

  const getOrbStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      background: 'radial-gradient(circle at 40% 40%, hsl(0 0% 22%), hsl(0 0% 8%))',
      boxShadow: '0 0 0 1px hsl(0 0% 15%)',
      transition: 'all 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
    }

    if (status === 'listening') {
      return {
        ...base,
        background: 'radial-gradient(circle at 40% 40%, hsl(0 0% 30%), hsl(0 0% 10%))',
        boxShadow: '0 0 40px 8px hsla(0, 0%, 95%, 0.06), 0 0 0 1px hsl(0 0% 20%)',
      }
    }
    if (status === 'thinking') {
      return {
        ...base,
        background: 'radial-gradient(circle at 50% 50%, hsl(0 0% 25%), hsl(0 0% 8%))',
        boxShadow: '0 0 60px 12px hsla(0, 0%, 95%, 0.08), 0 0 0 1px hsl(0 0% 22%)',
      }
    }
    if (status === 'speaking') {
      return {
        ...base,
        background: 'radial-gradient(circle at 40% 40%, hsl(0 0% 35%), hsl(0 0% 12%))',
        boxShadow: '0 0 80px 16px hsla(0, 0%, 95%, 0.1), 0 0 0 1px hsl(0 0% 25%)',
      }
    }
    if (status === 'connecting') {
      return {
        ...base,
        background: 'radial-gradient(circle at 50% 50%, hsl(0 0% 18%), hsl(0 0% 6%))',
        boxShadow: '0 0 20px 4px hsla(0, 0%, 95%, 0.04), 0 0 0 1px hsl(0 0% 15%)',
      }
    }
    return base
  }

  const getAnimationClass = () => {
    if (status === 'idle') return ''
    if (status === 'connecting') return 'animate-pulse'
    if (status === 'listening') return ''
    if (status === 'thinking') return 'animate-pulse'
    if (status === 'speaking') return ''
    return ''
  }

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer ripple rings */}
      {status === 'listening' && (
        <>
          <div
            className="absolute w-56 h-56 rounded-full border border-foreground/5"
            style={{
              animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
            }}
          />
          <div
            className="absolute w-64 h-64 rounded-full border border-foreground/[0.03]"
            style={{
              animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite 0.5s',
            }}
          />
        </>
      )}

      {status === 'speaking' && (
        <>
          <div
            className="absolute w-52 h-52 rounded-full bg-foreground/[0.03]"
            style={{
              animation: 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }}
          />
          <div
            className="absolute w-60 h-60 rounded-full bg-foreground/[0.02]"
            style={{
              animation: 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite 0.3s',
            }}
          />
          <div
            className="absolute w-68 h-68 rounded-full bg-foreground/[0.01]"
            style={{
              animation: 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite 0.6s',
              width: '17rem',
              height: '17rem',
            }}
          />
        </>
      )}

      {status === 'thinking' && (
        <div
          className="absolute w-56 h-56 rounded-full border border-foreground/5"
          style={{
            animation: 'spin 4s linear infinite',
            borderTopColor: 'hsla(0, 0%, 95%, 0.15)',
          }}
        />
      )}

      {/* Main orb */}
      <div
        className={`${orbBaseClasses} ${getAnimationClass()}`}
        style={getOrbStyles()}
      >
        {/* Inner glow */}
        <div
          className="absolute inset-4 rounded-full"
          style={{
            background: isActive
              ? 'radial-gradient(circle at 45% 45%, hsla(0,0%,95%,0.08), transparent 70%)'
              : 'radial-gradient(circle at 45% 45%, hsla(0,0%,95%,0.04), transparent 70%)',
            transition: 'all 0.7s ease',
          }}
        />

        {/* Center dot */}
        <div
          className="w-3 h-3 rounded-full bg-foreground/30 transition-all duration-500"
          style={{
            boxShadow: isActive ? '0 0 12px 4px hsla(0,0%,95%,0.15)' : 'none',
            transform: isActive ? 'scale(1.2)' : 'scale(1)',
            backgroundColor: isConnecting
              ? 'hsla(0,0%,95%,0.2)'
              : status === 'error'
                ? 'hsla(0,63%,50%,0.6)'
                : 'hsla(0,0%,95%,0.3)',
          }}
        />
      </div>
    </div>
  )
}
