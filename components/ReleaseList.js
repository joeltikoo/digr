import SearchLinks from './SearchLinks'

// used for both the "tracks" and "albums" columns
export default function ReleaseList({ title, items, artistName }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest mb-2" style={{color: 'var(--color-muted-strong)'}}>{title}</p>
      {items.map((item, i) => (
        <div key={i} className="mb-2">
          <p className="text-sm">
            {item.url ? (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline" title="Open on Deezer">
                {item.title}
              </a>
            ) : (
              item.title
            )}
            {item.year && (
              <span className="ml-2" style={{color: 'var(--color-muted-strong)'}}>{item.year}</span>
            )}
          </p>
          <SearchLinks query={`${artistName} ${item.title}`} compact />
        </div>
      ))}
    </div>
  )
}