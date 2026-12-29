'use client'

import { useState, useRef } from 'react'

// keeps track of whichever clip is playing so only one plays at a time
let currentAudio = null

function formatTime(s) {
  if (!s || isNaN(s)) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export default function PreviewPlayer({ src }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(30)

  function toggle() {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      if (currentAudio && currentAudio !== el) currentAudio.pause()
      currentAudio = el
      el.play().catch(() => setPlaying(false))
    } else {
      el.pause()
    }
  }

  function seek(e) {
    const el = audioRef.current
    if (!el) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    el.currentTime = pct * duration
    setCurrent(el.currentTime)
  }

  const pct = duration ? (current / duration) * 100 : 0

  return (
    <div className="flex items-center gap-3">
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrent(0) }}
        onTimeUpdate={e => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={e => setDuration(e.currentTarget.duration || 30)}
      />

      <button
        onClick={toggle}
        aria-label={playing ? 'Pause preview' : 'Play preview'}
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition hover:opacity-80"
        style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
      >
        {playing ? (
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <div className="flex-1 h-4 flex items-center cursor-pointer" onClick={seek}>
        <div className="w-full h-1 rounded-full overflow-hidden" style={{backgroundColor: 'var(--color-border)'}}>
          <div
            className="h-full rounded-full"
            style={{width: `${pct}%`, backgroundColor: 'var(--color-accent)'}}
          />
        </div>
      </div>

      <span className="text-xs tabular-nums shrink-0" style={{color: 'var(--color-muted-strong)'}}>
        {formatTime(current)} / {formatTime(duration)}
      </span>
    </div>
  )
}