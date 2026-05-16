'use client'

import { Download, User, Bot } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import type { Message } from '@/types'

interface MessageBubbleProps {
  message: Message
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  const handleDownload = () => {
    if (!message.fileUrl || !message.fileName) return
    const link = document.createElement('a')
    link.href = message.fileUrl
    link.download = message.fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const modeBadgeColor = {
    normal: 'bg-blue-900/40 text-blue-300 border-blue-800/50',
    programming: 'bg-violet-900/40 text-violet-300 border-violet-800/50',
    image: 'bg-pink-900/40 text-pink-300 border-pink-800/50',
  }[message.mode]

  return (
    <div
      className={`flex gap-3 w-full animate-fade-in ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      <div
        className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
          ${isUser
            ? 'bg-blue-600 text-white'
            : 'bg-gradient-to-br from-violet-600 to-pink-600 text-white'
          }
        `}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>

      {/* Bubble */}
      <div
        className={`
          relative max-w-[80%] rounded-2xl px-4 py-3 shadow-md
          ${isUser
            ? 'bg-blue-600/20 border border-blue-700/40 text-gray-100 rounded-tr-sm'
            : 'bg-gray-900 border border-gray-800 text-gray-100 rounded-tl-sm'
          }
        `}
      >
        {/* Mode badge for assistant messages */}
        {!isUser && (
          <span
            className={`inline-flex items-center mb-2 px-1.5 py-0.5 rounded text-[10px] font-medium border ${modeBadgeColor}`}
          >
            {message.mode}
          </span>
        )}

        {/* Image output */}
        {message.imageUrl && (
          <div className="mb-3">
            <img
              src={message.imageUrl}
              alt="Generated image"
              className="rounded-lg max-w-full w-64 h-64 object-cover border border-gray-700"
              loading="lazy"
            />
          </div>
        )}

        {/* Text content */}
        {message.content && (
          <div
            className={`prose prose-invert prose-sm max-w-none
              prose-p:my-1.5 prose-p:leading-relaxed
              prose-headings:text-gray-100 prose-headings:font-semibold
              prose-code:text-violet-300 prose-code:bg-gray-800 prose-code:rounded prose-code:px-1 prose-code:py-0.5
              prose-pre:bg-gray-950 prose-pre:border prose-pre:border-gray-800 prose-pre:rounded-lg
              prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
              prose-strong:text-gray-100
              prose-ul:my-1.5 prose-li:my-0.5
              prose-blockquote:border-gray-600 prose-blockquote:text-gray-400
            `}
          >
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        {/* File download */}
        {message.fileUrl && message.fileName && (
          <button
            onClick={handleDownload}
            className="mt-3 flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700
              border border-gray-700 rounded-lg text-sm text-gray-300 hover:text-gray-100
              transition-colors duration-150"
          >
            <Download size={14} />
            <span>{message.fileName}</span>
          </button>
        )}

        {/* Timestamp */}
        <p className={`text-[10px] mt-1.5 ${isUser ? 'text-blue-400/60' : 'text-gray-600'}`}>
          {message.timestamp instanceof Date
            ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}
