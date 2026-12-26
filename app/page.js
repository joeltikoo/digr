'use client'

import { useState, useEffect, useRef, useMemo } from 'react'

// keeps track of whichever clip is playing so only one plays at a time
let currentAudio = null

// ---------- dig score card settings ----------
const SITE_URL = 'digr.cc.cd'
const CARD_W = 1080
const CARD_H = 1350
const CARD_ACCENT = '#d4f542' // must be a 6-digit hex
const MAINSTREAM_FANS = 250000 // fans at which an artist scores 0% underground
const CARD_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// 0 fans = 100%, 250k+ fans = 0%. square-root scale so small differences
// between tiny artists still show up (about 1,240 fans -> 93%)
function artistScore(fans) {
  return Math.max(0, Math.min(100, 100 * (1 - Math.sqrt(fans / MAINSTREAM_FANS))))
}

function computeDigScore(results) {
  const rated = results.filter(a => a.onDeezer && typeof a.fans === 'number')
  if (rated.length === 0) return null

  const scores = rated.map(a => artistScore(a.fans))
  const score = Math.round(scores.reduce((x, y) => x + y, 0) / scores.length)

  const sorted = rated.map(a => a.fans).sort((x, y) => x - y)
  const mid = Math.floor(sorted.length / 2)
  const medianFans =
    sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)

  // show the most underground artists that have a photo
  const featured = rated
    .filter(a => a.image)
    .sort((x, y) => x.fans - y.fans)
    .slice(0, 4)

  return { score, medianFans, ratedCount: rated.length, featured }
}

function promptText(q) {
  if (!q) return ''
  if (q.vibe) return q.vibe
  if (q.seeds) return `like ${q.seeds}`
  return q.refs || ''
}

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1)
  return t.trimEnd() + '…'
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = fitText(ctx, kept[maxLines - 1] + '…', maxWidth)
    return kept
  }
  return lines
}

async function renderCard({ stats, query }) {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')
  const pad = 80
  const inner = CARD_W - pad * 2

  // background + soft glow
  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  const glow = ctx.createRadialGradient(CARD_W / 2, 0, 0, CARD_W / 2, 0, 900)
  glow.addColorStop(0, CARD_ACCENT)
  glow.addColorStop(1, CARD_ACCENT + '00')
  ctx.globalAlpha = 0.16
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  ctx.globalAlpha = 1

  // border
  roundRectPath(ctx, 24, 24, CARD_W - 48, CARD_H - 48, 36)
  ctx.strokeStyle = '#222'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textBaseline = 'alphabetic'

  // header
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 52px ${CARD_FONT}`
  ctx.fillText('DIGR', pad, 140)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#888888'
  ctx.font = `700 26px ${CARD_FONT}`
  ctx.fillText('DIG SCORE', CARD_W - pad, 138)

  // artist photos
  let y = 200
  const feat = stats.featured
  if (feat.length > 0) {
    const imgs = await Promise.all(
      feat.map(a => loadImage(`/api/img?url=${encodeURIComponent(a.image)}`))
    )
    const d = 200
    const gap = 40
    const total = feat.length * d + (feat.length - 1) * gap
    const startX = (CARD_W - total) / 2

    feat.forEach((a, i) => {
      const x = startX + i * (d + gap)
      const cx = x + d / 2
      const cy = y + d / 2
      const img = imgs[i]

      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
      if (img) {
        const s = Math.min(img.width, img.height)
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, x, y, d, d)
      } else {
        ctx.fillStyle = '#1a1a1a'
        ctx.fillRect(x, y, d, d)
        ctx.fillStyle = '#666666'
        ctx.font = `800 80px ${CARD_FONT}`
        ctx.textAlign = 'center'
        ctx.fillText((a.name[0] || '?').toUpperCase(), cx, cy + 28)
      }
      ctx.restore()

      ctx.beginPath()
      ctx.arc(cx, cy, d / 2 + 6, 0, Math.PI * 2)
      ctx.strokeStyle = '#2a2a2a'
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.fillStyle = '#bbbbbb'
      ctx.font = `600 26px ${CARD_FONT}`
      ctx.fillText(fitText(ctx, a.name, d + gap - 8), cx, y + d + 52)
    })

    y += d + 52 + 50
  }

  // the vibe prompt
  const text = promptText(query)
  if (text) {
    ctx.textAlign = 'left'
    ctx.fillStyle = '#777777'
    ctx.font = `700 24px ${CARD_FONT}`
    ctx.fillText('THE VIBE', pad, y + 30)
    ctx.fillStyle = '#f2f2f2'
    ctx.font = `italic 600 46px ${CARD_FONT}`
    const lines = wrapLines(ctx, `“${text}”`, inner, 3)
    lines.forEach((l, i) => ctx.fillText(l, pad, y + 100 + i * 60))
  }

  // big score
  ctx.textAlign = 'left'
  ctx.fillStyle = CARD_ACCENT
  ctx.font = `800 280px ${CARD_FONT}`
  const num = String(stats.score)
  ctx.fillText(num, pad, 1020)
  const numW = ctx.measureText(num).width
  ctx.font = `800 140px ${CARD_FONT}`
  ctx.fillText('%', pad + numW + 10, 1020)

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 64px ${CARD_FONT}`
  ctx.fillText('UNDERGROUND', pad, 1100)

  // meter
  roundRectPath(ctx, pad, 1140, inner, 18, 9)
  ctx.fillStyle = '#1e1e1e'
  ctx.fill()
  const fillW = Math.max(18, (inner * stats.score) / 100)
  roundRectPath(ctx, pad, 1140, fillW, 18, 9)
  ctx.fillStyle = CARD_ACCENT
  ctx.fill()

  // stat line
  ctx.fillStyle = '#bbbbbb'
  ctx.font = `600 32px ${CARD_FONT}`
  const fanWord = stats.medianFans === 1 ? 'fan' : 'fans'
  ctx.fillText(
    fitText(
      ctx,
      `${stats.ratedCount} artists dug · median ${stats.medianFans.toLocaleString()} ${fanWord} on Deezer`,
      inner
    ),
    pad,
    1215
  )

  // footer
  ctx.beginPath()
  ctx.moveTo(pad, 1250)
  ctx.lineTo(CARD_W - pad, 1250)
  ctx.strokeStyle = '#222222'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 32px ${CARD_FONT}`
  ctx.fillText(SITE_URL, pad, 1300)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#777777'
  ctx.font = `600 26px ${CARD_FONT}`
  ctx.fillText('find music you’ve never heard of', CARD_W - pad, 1298)

  return canvas
}

function DigScoreCard({ results, query }) {
  const stats = useMemo(() => computeDigScore(results), [results])
  const [busy, setBusy] = useState(false)
  const [url, setUrl] = useState(null)
  const [blob, setBlob] = useState(null)
  const [failed, setFailed] = useState(false)

  // free the preview URL when it changes or the component goes away
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  if (!stats) return null

  async function generate() {
    setBusy(true)
    setFailed(false)
    try {
      const canvas = await renderCard({ stats, query })
      const b = await new Promise(res => canvas.toBlob(res, 'image/png'))
      if (!b) throw new Error('could not create image')
      setBlob(b)
      setUrl(URL.createObjectURL(b))
    } catch (err) {
      setFailed(true)
    }
    setBusy(false)
  }

  function download() {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = 'digr-dig-score.png'
    a.click()
  }

  async function share() {
    if (!blob) return
    const file = new File([blob], 'digr-dig-score.png', { type: 'image/png' })
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'My DIGR Dig Score',
          text: `${stats.score}% underground on DIGR — ${SITE_URL}`
        })
      } catch {
        // user closed the share sheet
      }
    } else {
      download()
    }
  }

  const canShare = typeof navigator !== 'undefined' && !!navigator.canShare

  return (
    <div className="border rounded-lg p-4" style={{borderColor: 'var(--color-border)'}}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">
          your dig score: <span className="font-bold">{stats.score}%</span> underground
        </p>
        <button
          onClick={generate}
          disabled={busy}
          className="text-xs border rounded px-3 py-1.5 transition hover:opacity-80 disabled:opacity-40 shrink-0"
          style={{borderColor: 'var(--color-border)', color: 'var(--color-muted)'}}
        >
          {busy ? 'making card...' : url ? 'remake card' : 'make shareable card'}
        </button>
      </div>

      {failed && (
        <p className="text-xs mt-3 text-red-400">couldn&apos;t make the card, try again</p>
      )}

      {url && (
        <div className="mt-4">
          <img
            src={url}
            alt="Your DIGR dig score card"
            className="w-full max-w-xs mx-auto rounded-lg border"
            style={{borderColor: 'var(--color-border)'}}
          />
          <div className="flex gap-2 justify-center mt-3">
            <button
              onClick={download}
              className="text-xs font-bold rounded px-4 py-2 transition hover:opacity-80"
              style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
            >
              download png
            </button>
            {canShare && (
              <button
                onClick={share}
                className="text-xs border rounded px-4 py-2 transition hover:opacity-80"
                style={{borderColor: 'var(--color-border)', color: 'var(--color-muted)'}}
              >
                share
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const PLATFORMS = [
  {
    key: 'spotify',
    name: 'Spotify',
    color: '#1DB954',
    url: q => `https://open.spotify.com/search/${encodeURIComponent(q)}`,
    path: 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z'
  },
  {
    key: 'applemusic',
    name: 'Apple Music',
    color: '#FA243C',
    url: q => `https://music.apple.com/search?term=${encodeURIComponent(q)}`,
    path: 'M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z'
  },
  {
    key: 'youtube',
    name: 'YouTube',
    color: '#FF0000',
    url: q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'
  },
  {
    key: 'soundcloud',
    name: 'SoundCloud',
    color: '#FF5500',
    url: q => `https://soundcloud.com/search?q=${encodeURIComponent(q)}`,
    path: 'M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z'
  },
  {
    key: 'lastfm',
    name: 'Last.fm',
    color: '#D51007',
    url: q => `https://www.last.fm/search?q=${encodeURIComponent(q)}`,
    path: 'M10.584 17.21l-.88-2.392s-1.43 1.594-3.573 1.594c-1.897 0-3.244-1.649-3.244-4.288 0-3.382 1.704-4.591 3.381-4.591 2.42 0 3.189 1.567 3.849 3.574l.88 2.749c.88 2.666 2.529 4.81 7.285 4.81 3.409 0 5.718-1.044 5.718-3.793 0-2.227-1.265-3.381-3.63-3.931l-1.758-.385c-1.21-.275-1.567-.77-1.567-1.595 0-.934.742-1.484 1.952-1.484 1.32 0 2.034.495 2.144 1.677l2.749-.33c-.22-2.474-1.924-3.492-4.729-3.492-2.474 0-4.893.935-4.893 3.932 0 1.87.907 3.051 3.189 3.601l1.87.44c1.402.33 1.869.907 1.869 1.704 0 1.017-.99 1.43-2.86 1.43-2.776 0-3.93-1.457-4.59-3.464l-.907-2.75c-1.155-3.573-2.997-4.893-6.653-4.893C2.144 5.333 0 7.89 0 12.233c0 4.18 2.144 6.434 5.993 6.434 3.106 0 4.591-1.457 4.591-1.457z'
  }
]

// small brand icons that link to a search on each platform.
// compact = slightly smaller, used under tracks and albums
function SearchLinks({ query, compact = false }) {
  const box = compact ? 'w-5 h-5' : 'w-6 h-6'
  const icon = compact ? 'w-3 h-3' : 'w-3.5 h-3.5'

  return (
    <div className="flex items-center gap-0.5">
      {PLATFORMS.map(p => (
        <a
          key={p.key}
          href={p.url(query)}
          target="_blank"
          rel="noopener noreferrer"
          title={`Search "${query}" on ${p.name}`}
          aria-label={`Search ${query} on ${p.name}`}
          style={{ '--brand': p.color }}
          className={`${box} inline-flex items-center justify-center rounded transition-colors text-[color:var(--color-muted-strong)] hover:text-[color:var(--brand)]`}
        >
          <svg className={icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={p.path} />
          </svg>
        </a>
      ))}
    </div>
  )
}

function formatTime(s) {
  if (!s || isNaN(s)) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function PreviewPlayer({ src }) {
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

function SkeletonCard() {
  return (
    <div className="border rounded-lg p-5 animate-pulse" style={{borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)'}}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="h-5 rounded w-36 mb-2" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-24" style={{backgroundColor: 'var(--color-border)'}}></div>
        </div>
        <div className="h-6 rounded w-20" style={{backgroundColor: 'var(--color-border)'}}></div>
      </div>
      <div className="h-3 rounded w-full mb-2" style={{backgroundColor: 'var(--color-border)'}}></div>
      <div className="h-3 rounded w-3/4 mb-6" style={{backgroundColor: 'var(--color-border)'}}></div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="h-2 rounded w-12 mb-3" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-full mb-2" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-4/5 mb-2" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-3/5" style={{backgroundColor: 'var(--color-border)'}}></div>
        </div>
        <div>
          <div className="h-2 rounded w-12 mb-3" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-full mb-2" style={{backgroundColor: 'var(--color-border)'}}></div>
          <div className="h-3 rounded w-4/5" style={{backgroundColor: 'var(--color-border)'}}></div>
        </div>
      </div>
    </div>
  )
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="text-sm border rounded px-3 py-1.5 transition flex items-center gap-2 link-hover"
      style={{color: 'var(--color-muted)', borderColor: 'var(--color-border)'}}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )}
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  )
}

export default function Home() {
  const [theme, setTheme] = useState('dark')
  const [vibe, setVibe] = useState('')
  const [seeds, setSeeds] = useState('')
  const [refs, setRefs] = useState('')
  const [results, setResults] = useState([])
  const [lastQuery, setLastQuery] = useState(null)
  const [runId, setRunId] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('digr-theme')
    if (saved) setTheme(saved)
  }, [])

  useEffect(() => {
    localStorage.setItem('digr-theme', theme)
    if (theme === 'light') {
      document.documentElement.classList.add('light')
    } else {
      document.documentElement.classList.remove('light')
    }
  }, [theme])

  function toggleTheme() {
    setTheme(t => t === 'dark' ? 'light' : 'dark')
  }

  async function dig() {
    if (!vibe && !seeds && !refs) return
    setLoading(true)
    setResults([])
    setError('')
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vibe, seeds, refs })
      })
      const data = await res.json()
      if (res.status === 429) {
        setError(data.error)
        setLoading(false)
        return
      }
      if (data.error) throw new Error(data.error)
      setResults(data.artists)
      setLastQuery({ vibe, seeds, refs })
      setRunId(r => r + 1)
    } catch (err) {
      setError('something went wrong, try again')
    }
    setLoading(false)
  }

  return (
    <main className="min-h-screen" style={{backgroundColor: 'var(--color-bg)', color: 'var(--color-text)'}}>
      {/* NAV */}
      <nav className="border-b px-6 py-4 flex justify-between items-center" style={{borderColor: 'var(--color-border)'}}>
        <span className="font-bold text-lg tracking-tight">DIGR</span>
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/joeltikoo/digr"
            target="_blank"
            className="text-sm transition"
            style={{color: 'var(--color-muted)'}}
          >
            GitHub
          </a>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </nav>

      {/* HERO */}
      <section className="max-w-2xl mx-auto px-6 pt-20 pb-12 text-center">
        <h1 className="text-5xl font-bold tracking-tight mb-4">
          find music you&apos;ve never heard of
        </h1>
        <p className="text-lg" style={{color: 'var(--color-muted)'}}>
          describe a vibe, drop some artists you like — DIGR finds underground artists the algorithm never shows you
        </p>
      </section>

      {/* FORM */}
      <section className="max-w-2xl mx-auto px-6 pb-16">
        <div className="flex flex-col gap-3">
          <input
            className="border rounded-lg p-4 text-sm"
            style={{backgroundColor: 'var(--color-input-bg)', borderColor: 'var(--color-input-border)', color: 'var(--color-text)'}}
            placeholder="describe the vibe... (e.g. dark, lo-fi, paranoid late night energy)"
            value={vibe}
            onChange={e => setVibe(e.target.value)}
          />
          <input
            className="border rounded-lg p-4 text-sm"
            style={{backgroundColor: 'var(--color-input-bg)', borderColor: 'var(--color-input-border)', color: 'var(--color-text)'}}
            placeholder="artists you already like (comma separated)"
            value={seeds}
            onChange={e => setSeeds(e.target.value)}
          />
          <input
            className="border rounded-lg p-4 text-sm"
            style={{backgroundColor: 'var(--color-input-bg)', borderColor: 'var(--color-input-border)', color: 'var(--color-text)'}}
            placeholder="reference songs or albums (optional)"
            value={refs}
            onChange={e => setRefs(e.target.value)}
          />
          <button
            onClick={dig}
            disabled={loading || (!vibe && !seeds && !refs)}
            className="font-bold py-4 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
            style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
          >
            {loading ? 'digging...' : results.length > 0 ? 'dig again' : 'dig'}
          </button>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        </div>

        {/* SKELETONS */}
        {loading && (
          <div className="mt-10 flex flex-col gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* RESULTS */}
        {results.length > 0 && (
          <div className="mt-10 flex flex-col gap-5">
            <p className="text-sm" style={{color: 'var(--color-muted)'}}>{results.length} artists found</p>

            {/* DIG SCORE */}
            <DigScoreCard key={runId} results={results} query={lastQuery} />

            {results.map((a, i) => (
              <div key={i} className="border rounded-lg p-5 transition card-hover" style={{borderColor: 'var(--color-border)'}}>

                {/* image + name + vibe */}
                <div className="flex justify-between items-start mb-3 gap-3">
                  <div className="flex items-center gap-3">
                    {a.image && (
                      <img
                        src={a.image}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover"
                        style={{backgroundColor: 'var(--color-border)'}}
                      />
                    )}
                    <div>
                      <h2 className="font-bold text-lg">{a.name}</h2>
                      <p className="text-sm" style={{color: 'var(--color-muted)'}}>{a.genre}</p>
                    </div>
                  </div>
                  <span className="text-xs border px-2 py-1 rounded shrink-0" style={{color: 'var(--color-muted)', borderColor: 'var(--color-border)'}}>
                    {a.vibe}
                  </span>
                </div>

                <p className="text-sm mb-3" style={{color: 'var(--color-muted-strong)'}}>{a.why}</p>

                {/* artist search icons */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs" style={{color: 'var(--color-muted-strong)'}}>listen on</span>
                  <SearchLinks query={a.name} />
                </div>

                {/* obscurity */}
                {a.obscurity ? (
                  <p className="text-xs mb-1" style={{color: 'var(--color-muted-strong)'}}>
                    obscurity: <span className="opacity-80">{a.obscurity}</span>
                    {a.fans > 0 && (
                      <span className="ml-2">({a.fans.toLocaleString()} fans on Deezer)</span>
                    )}
                  </p>
                ) : (
                  a.onDeezer === false && (
                    <p className="text-xs mb-1" style={{color: 'var(--color-muted-strong)'}}>not found on Deezer</p>
                  )
                )}

                {/* similar artists */}
                {a.similar?.length > 0 && (
                  <p className="text-xs mb-3" style={{color: 'var(--color-muted-strong)'}}>
                    similar: <span className="opacity-80">{a.similar.join(', ')}</span>
                  </p>
                )}

                {/* 30s preview */}
                {a.previewUrl && (
                  <div className="mb-3">
                    <p className="text-xs mb-2" style={{color: 'var(--color-muted-strong)'}}>
                      preview: <span className="opacity-80">{a.previewTitle}</span>
                      {a.deezerUrl && (
                        <a
                          href={a.deezerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 underline"
                        >
                          open on Deezer
                        </a>
                      )}
                    </p>
                    <PreviewPlayer src={a.previewUrl} />
                  </div>
                )}

                {/* tracks + albums, each with search icons */}
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-2" style={{color: 'var(--color-muted-strong)'}}>tracks</p>
                    {a.tracks.map((t, j) => (
                      <div key={j} className="mb-2">
                        <p className="text-sm">
                          {t.url ? (
                            <a href={t.url} target="_blank" rel="noopener noreferrer" className="hover:underline" title="Open on Deezer">
                              {t.title}
                            </a>
                          ) : (
                            t.title
                          )}
                          {t.year && (
                            <span className="ml-2" style={{color: 'var(--color-muted-strong)'}}>{t.year}</span>
                          )}
                        </p>
                        <SearchLinks query={`${a.name} ${t.title}`} compact />
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-2" style={{color: 'var(--color-muted-strong)'}}>albums</p>
                    {a.albums.map((al, j) => (
                      <div key={j} className="mb-2">
                        <p className="text-sm">
                          {al.url ? (
                            <a href={al.url} target="_blank" rel="noopener noreferrer" className="hover:underline" title="Open on Deezer">
                              {al.title}
                            </a>
                          ) : (
                            al.title
                          )}
                          {al.year && (
                            <span className="ml-2" style={{color: 'var(--color-muted-strong)'}}>{al.year}</span>
                          )}
                        </p>
                        <SearchLinks query={`${a.name} ${al.title}`} compact />
                      </div>
                    ))}
                  </div>
                </div>
                {a.onDeezer === false && (
                  <p className="text-xs mt-1" style={{color: 'var(--color-muted-strong)'}}>
                    couldn&apos;t verify these tracks, they&apos;re AI suggestions
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t" style={{borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)'}}>
        <div className="max-w-2xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-bold mb-10 text-center">how it works</h2>
          <div className="grid grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-3xl mb-3">01</div>
              <p className="text-sm" style={{color: 'var(--color-muted)'}}>describe the vibe or drop artists you already like</p>
            </div>
            <div>
              <div className="text-3xl mb-3">02</div>
              <p className="text-sm" style={{color: 'var(--color-muted)'}}>AI digs through underground artists to find your match</p>
            </div>
            <div>
              <div className="text-3xl mb-3">03</div>
              <p className="text-sm" style={{color: 'var(--color-muted)'}}>get niche recs with tracks and albums to start with</p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t px-6 py-6 flex justify-between items-center text-sm" style={{borderColor: 'var(--color-border)'}}>
        <span style={{color: 'var(--color-muted-strong)'}}>DIGR — free to use</span>
        <a
          href="https://github.com/joeltikoo/digr"
          target="_blank"
          className="transition"
          style={{color: 'var(--color-muted-strong)'}}
        >
          open source
        </a>
      </footer>
    </main>
  )
}
