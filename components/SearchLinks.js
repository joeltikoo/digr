import { PLATFORMS } from '../lib/platforms'

// small brand icons that link to a search on each platform.
// compact = slightly smaller, used under tracks and albums
export default function SearchLinks({ query, compact = false }) {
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