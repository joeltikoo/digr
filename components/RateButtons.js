export default function RateButtons({ liked, disliked, onLike, onDislike }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        onClick={onLike}
        aria-pressed={liked}
        aria-label={liked ? 'Remove like' : 'Like this artist'}
        title={liked ? 'Liked' : 'Like'}
        className="w-8 h-8 rounded-full border flex items-center justify-center transition hover:opacity-80"
        style={
          liked
            ? {backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)', borderColor: 'var(--color-accent)'}
            : {borderColor: 'var(--color-border)', color: 'var(--color-muted)'}
        }
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
        </svg>
      </button>
      <button
        onClick={onDislike}
        aria-pressed={disliked}
        aria-label={disliked ? 'Remove dislike' : 'Dislike this artist'}
        title={disliked ? 'Disliked' : 'Dislike'}
        className="w-8 h-8 rounded-full border flex items-center justify-center transition hover:opacity-80"
        style={
          disliked
            ? {borderColor: '#f87171', color: '#f87171'}
            : {borderColor: 'var(--color-border)', color: 'var(--color-muted)'}
        }
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}