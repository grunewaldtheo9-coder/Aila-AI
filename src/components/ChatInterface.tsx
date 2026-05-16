'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { Send, Square, Sparkles } from 'lucide-react'
import ModeSelector from './ModeSelector'
import MessageBubble from './MessageBubble'
import type { Message, Mode } from '@/types'

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

const WELCOME_MESSAGES: Record<Mode, string> = {
  normal: "Hello! I'm **Aila AI**, your intelligent assistant. Ask me anything — I'm here to help with quick, accurate answers.",
  programming: "Hello! I'm **Aila AI** in **Programming Mode**. I specialize in deep code analysis, debugging, architecture reviews, and producing complete working solutions. Share your code or describe your problem!",
  image: "Hello! I'm **Aila AI** in **Image Creation Mode**. Describe any scene, concept, or idea and I'll generate a visual for you. What would you like to create?",
}

export default function ChatInterface() {
  const [mode, setMode] = useState<Mode>('normal')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Initialize welcome message when mode changes
  useEffect(() => {
    setMessages([
      {
        id: generateId(),
        role: 'assistant',
        content: WELCOME_MESSAGES[mode],
        mode,
        timestamp: new Date(),
      },
    ])
  }, [mode])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleModeChange = (newMode: Mode) => {
    if (isLoading) {
      abortControllerRef.current?.abort()
      setIsLoading(false)
    }
    setMode(newMode)
    setInput('')
  }

  const handleStop = () => {
    abortControllerRef.current?.abort()
    setIsLoading(false)
  }

  const handleSend = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      mode,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // Auto-resize textarea back
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      if (mode === 'image') {
        const res = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: trimmed }),
          signal: controller.signal,
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Unknown error' }))
          throw new Error(err.error || `HTTP ${res.status}`)
        }

        const data = await res.json()
        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: `Here's your generated image for: **${trimmed}**`,
          imageUrl: data.imageUrl,
          mode,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, assistantMessage])
      } else {
        // Build conversation history for chat
        const conversationHistory = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role,
            content: m.content,
          }))
        conversationHistory.push({ role: 'user', content: trimmed })

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: conversationHistory, mode }),
          signal: controller.signal,
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Unknown error' }))
          throw new Error(err.error || `HTTP ${res.status}`)
        }

        const data = await res.json()
        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: data.content,
          mode,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, assistantMessage])
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return

      const errorMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: `Sorry, something went wrong. ${err instanceof Error ? err.message : 'Please try again.'}`,
        mode,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }, [input, isLoading, mode, messages])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    // Auto-resize
    const ta = e.target
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'
  }

  const modeAccentClass = {
    normal: 'from-blue-600 to-blue-500',
    programming: 'from-violet-600 to-purple-500',
    image: 'from-pink-600 to-rose-500',
  }[mode]

  const sendButtonClass = {
    normal: 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/40',
    programming: 'bg-violet-600 hover:bg-violet-500 shadow-violet-900/40',
    image: 'bg-pink-600 hover:bg-pink-500 shadow-pink-900/40',
  }[mode]

  return (
    <div className="flex flex-col h-screen bg-gray-950">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${modeAccentClass} flex items-center justify-center shadow-lg flex-shrink-0`}>
              <Sparkles size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-gray-100 leading-tight">Aila AI</h1>
              <p className="text-[11px] text-gray-500 leading-tight hidden sm:block">Multi-modal AI Assistant</p>
            </div>
          </div>

          {/* Mode Selector */}
          <ModeSelector mode={mode} onChange={handleModeChange} />
        </div>
      </header>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex gap-3 animate-fade-in">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-pink-600 flex items-center justify-center">
                <Sparkles size={14} className="text-white animate-pulse" />
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:300ms]" />
                </span>
                <span className="text-gray-500 text-sm">Aila is thinking…</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 border-t border-gray-800 bg-gray-950/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-end gap-2 bg-gray-900 border border-gray-800 rounded-2xl px-4 py-2 focus-within:border-gray-700 transition-colors duration-200">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaInput}
              onKeyDown={handleKeyDown}
              placeholder={
                mode === 'image'
                  ? 'Describe the image you want to generate…'
                  : mode === 'programming'
                  ? 'Paste your code or describe your programming problem…'
                  : 'Ask me anything…'
              }
              rows={1}
              disabled={isLoading}
              className="flex-1 bg-transparent text-gray-100 placeholder-gray-600 text-sm leading-relaxed
                resize-none outline-none border-none min-h-[24px] max-h-[200px] py-1.5
                disabled:opacity-50"
              style={{ height: 'auto' }}
            />

            {isLoading ? (
              <button
                onClick={handleStop}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-gray-700 hover:bg-gray-600
                  flex items-center justify-center transition-colors duration-150 mb-0.5"
                title="Stop generation"
              >
                <Square size={14} className="text-gray-300" fill="currentColor" />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center
                  transition-all duration-150 shadow-lg mb-0.5
                  ${input.trim()
                    ? `${sendButtonClass} text-white`
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed shadow-none'
                  }`}
                title="Send message (Enter)"
              >
                <Send size={15} />
              </button>
            )}
          </div>
          <p className="text-[11px] text-gray-700 text-center mt-2">
            Press <kbd className="bg-gray-800 rounded px-1 py-0.5 text-gray-500">Enter</kbd> to send,{' '}
            <kbd className="bg-gray-800 rounded px-1 py-0.5 text-gray-500">Shift+Enter</kbd> for new line
          </p>
        </div>
      </div>
    </div>
  )
}
