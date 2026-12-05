'use client'

import { Zap, Code2, Image } from 'lucide-react'
import type { Mode } from '@/types'

interface ModeSelectorProps {
  mode: Mode
  onChange: (mode: Mode) => void
}

const modes: { id: Mode; label: string; icon: React.ReactNode; description: string }[] = [
  {
    id: 'normal',
    label: 'Normal',
    icon: <Zap size={15} />,
    description: 'Fast general Q&A',
  },
  {
    id: 'programming',
    label: 'Programming',
    icon: <Code2 size={15} />,
    description: 'Deep code analysis',
  },
  {
    id: 'image',
    label: 'Image Creation',
    icon: <Image size={15} />,
    description: 'Generate images',
  },
]

export default function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  return (
    <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1">
      {modes.map((m) => (
        <button
          key={m.id}
          onClick={() => onChange(m.id)}
          title={m.description}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium
            transition-all duration-200 whitespace-nowrap
            ${mode === m.id
              ? m.id === 'normal'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                : m.id === 'programming'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/30'
                : 'bg-pink-600 text-white shadow-lg shadow-pink-900/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
            }
          `}
        >
          {m.icon}
          <span className="hidden sm:inline">{m.label}</span>
        </button>
      ))}
    </div>
  )
}
