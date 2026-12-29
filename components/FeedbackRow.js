'use client'

import PreviewPlayer from './PreviewPlayer'
import RateButtons from './RateButtons'
import { REASONS, canShareGem } from '../lib/artist'

// preview player, like/dislike buttons, share-gem button, and dislike reasons + swap
export default function FeedbackRow({
  artist: a,
  liked,
  dislikeEntry,
  swapping,
  onLike,
  onDislike,
  onReason,
  onSwap,
  onShare
}) {
  const disliked = !!dislikeEntry

  return (
    <div className="mb-3">
      {a.previewUrl && (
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
      )}

      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          {a.previewUrl ? (
            <PreviewPlayer src={a.previewUrl} />
          ) : (
            <p className="text-xs" style={{color: 'var(--color-muted-strong)'}}>no preview available</p>
          )}
        </div>
        <RateButtons liked={liked} disliked={disliked} onLike={onLike} onDislike={onDislike} />
      </div>

      {/* liked: unlock the share card */}
      {liked && canShareGem(a) && (
        <button
          onClick={onShare}
          className="mt-3 inline-flex items-center gap-2 text-xs font-bold rounded px-3 py-1.5 transition hover:opacity-80"
          style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M12 3 3 9l9 12 9-12-9-6Z" />
            <path d="M3 9h18" />
          </svg>
          share gem
        </button>
      )}

      {/* disliked: optional reasons + swap */}
      {disliked && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {REASONS.map(r => (
            <button
              key={r.key}
              onClick={() => onReason(r.key)}
              className="text-xs border rounded-full px-3 py-1 transition hover:opacity-80"
              style={
                dislikeEntry.reason === r.key
                  ? {borderColor: 'var(--color-accent)', color: 'var(--color-text)'}
                  : {borderColor: 'var(--color-border)', color: 'var(--color-muted)'}
              }
            >
              {r.label}
            </button>
          ))}
          <button
            onClick={onSwap}
            disabled={swapping}
            className="text-xs font-bold rounded-full px-3 py-1 transition hover:opacity-80 disabled:opacity-40"
            style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
          >
            {swapping ? 'swapping...' : 'swap'}
          </button>
        </div>
      )}
    </div>
  )
}