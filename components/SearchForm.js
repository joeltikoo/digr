const inputClass = 'border rounded-lg p-4 text-sm'
const inputStyle = {
  backgroundColor: 'var(--color-input-bg)',
  borderColor: 'var(--color-input-border)',
  color: 'var(--color-text)'
}

export default function SearchForm({
  vibe, seeds, refs,
  onVibe, onSeeds, onRefs,
  onDig, loading, hasResults,
  showReset, onReset,
  error
}) {
  const fields = [
    { value: vibe, onChange: onVibe, placeholder: 'describe the vibe... (e.g. dark, lo-fi, paranoid late night energy)' },
    { value: seeds, onChange: onSeeds, placeholder: 'artists you already like (comma separated)' },
    { value: refs, onChange: onRefs, placeholder: 'reference songs or albums (optional)' }
  ]

  return (
    <div className="flex flex-col gap-3">
      {fields.map(f => (
        <input
          key={f.placeholder}
          className={inputClass}
          style={inputStyle}
          placeholder={f.placeholder}
          value={f.value}
          onChange={e => f.onChange(e.target.value)}
        />
      ))}

      <button
        onClick={onDig}
        disabled={loading || (!vibe && !seeds && !refs)}
        className="font-bold py-4 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
        style={{backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-text)'}}
      >
        {loading ? 'digging...' : hasResults ? 'dig again' : 'dig'}
      </button>

      {showReset && (
        <div className="flex justify-end">
          <button
            onClick={onReset}
            className="text-xs underline underline-offset-2 transition hover:opacity-70"
            style={{color: 'var(--color-muted-strong)'}}
            title="DIGR remembers your likes and skips on this device only"
          >
            reset taste memory
          </button>
        </div>
      )}

      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
    </div>
  )
}