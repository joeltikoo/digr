export default function GemShareModal({ gem, onClose }) {
  const [format, setFormat] = useState('post')
  const [rendered, setRendered] = useState(null) // { gem, format, url, blob }
  const [failedFormat, setFailedFormat] = useState(null)
  const [note, setNote] = useState('')

  // loading / failed / ready are worked out from the state above
  const ready = !!rendered && rendered.gem === gem && rendered.format === format
  const url = ready ? rendered.url : null
  const blob = ready ? rendered.blob : null
  const failed = !ready && failedFormat === format
  const busy = !ready && !failed

  const link = `https://${SITE_URL}/?seed=${encodeURIComponent(gem.name)}`
  const caption = `Only ${gem.fans.toLocaleString('en-US')} people have ${gem.name} on Deezer. Found them on DIGR: ${link}`
  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share

  // build the PNG whenever the format changes
  useEffect(() => {
    let alive = true
    let objectUrl = null

    renderGem(gem, format)
      .then(canvas => new Promise(res => canvas.toBlob(res, 'image/png')))
      .then(b => {
        if (!alive) return
        if (!b) throw new Error('no image')
        objectUrl = URL.createObjectURL(b)
        setRendered({ gem, format, url: objectUrl, blob: b })
      })
      .catch(() => {
        if (alive) setFailedFormat(format)
      })

    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [gem, format])

  // close on Escape, lock page scroll while open
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  function flash(msg) {
    setNote(msg)
    setTimeout(() => setNote(''), 1800)
  }

  function download() {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `digr-${slugify(gem.name)}.png`
    a.click()
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      flash('link copied')
    } catch {
      flash("couldn't copy the link")
    }
  }

  async function share() {
    if (!blob) return
    try {
      const file = new File([blob], `digr-${slugify(gem.name)}.png`, { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: caption })
      } else {
        await navigator.share({ text: caption, url: link })
      }
    } catch {
      // share sheet closed
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{backgroundColor: 'rgba(0,0,0,0.75)'}}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[92vh] overflow-y-auto rounded-xl border p-4"
        style={{backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text)'}}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <p className="font-bold text-sm">share this gem</p>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-7 h-7 rounded-full flex items-center justify-center transition hover:opacity-70"
            style={{color: 'var(--color-muted)'}}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* format toggle */}
        <div className="flex gap-2 mb-3">
          {Object.entries(FORMATS).map(([key, f]) => (
            <button
              key={key}
              onClick={() => setFormat(key)}
              className="text-xs border rounded px-3 py-1 transition"
              style={
                format === key
                  ? {backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)', borderColor: 'var(--color-accent)'}
                  : {borderColor: 'var(--color-border)', color: 'var(--color-muted)'}
              }
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* preview */}
        <div className="flex items-center justify-center mb-3 min-h-[200px]">
          {busy && <p className="text-xs" style={{color: 'var(--color-muted)'}}>making your card...</p>}
          {failed && <p className="text-xs text-red-400">couldn&apos;t make the card, close and try again</p>}
            {!busy && !failed && url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={`DIGR gem card for ${gem.name}`}
              className="rounded-lg border max-h-[55vh] w-auto max-w-full"
              style={{borderColor: 'var(--color-border)'}}
            />
          )}
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={download}
            disabled={!url || busy}
            className="text-xs font-bold rounded px-4 py-2 transition hover:opacity-80 disabled:opacity-40"
            style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
          >
            download png
          </button>
          <button
            onClick={copyLink}
            className="text-xs border rounded px-4 py-2 transition hover:opacity-80"
            style={{borderColor: 'var(--color-border)', color: 'var(--color-muted)'}}
          >
            copy link
          </button>
          {canNativeShare && (
            <button
              onClick={share}
              disabled={!blob || busy}
              className="text-xs border rounded px-4 py-2 transition hover:opacity-80 disabled:opacity-40"
              style={{borderColor: 'var(--color-border)', color: 'var(--color-muted)'}}
            >
              share
            </button>
          )}
        </div>

        <p className="text-xs text-center mt-3 h-4" style={{color: 'var(--color-muted-strong)'}}>{note}</p>
      </div>
    </div>
  )
}