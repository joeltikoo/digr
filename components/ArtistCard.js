import SearchLinks from './SearchLinks'
import ReleaseList from './ReleaseList'
import FeedbackRow from './FeedbackRow'

export default function ArtistCard({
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
  return (
    <div
      className="border rounded-lg p-5 transition card-hover"
      style={{borderColor: 'var(--color-border)', opacity: swapping ? 0.5 : 1}}
    >
      {/* image + name + vibe */}
      <div className="flex justify-between items-start mb-3 gap-3">
        <div className="flex items-center gap-3">
          {a.image && (
          // eslint-disable-next-line @next/next/no-img-element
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

      <FeedbackRow
        artist={a}
        liked={liked}
        dislikeEntry={dislikeEntry}
        swapping={swapping}
        onLike={onLike}
        onDislike={onDislike}
        onReason={onReason}
        onSwap={onSwap}
        onShare={onShare}
      />

      {/* tracks + albums */}
      <div className="grid grid-cols-2 gap-4 mt-3">
        <ReleaseList title="tracks" items={a.tracks} artistName={a.name} />
        <ReleaseList title="albums" items={a.albums} artistName={a.name} />
      </div>

      {a.onDeezer === false && (
        <p className="text-xs mt-1" style={{color: 'var(--color-muted-strong)'}}>
          couldn&apos;t verify these tracks, they&apos;re AI suggestions
        </p>
      )}
    </div>
  )
}