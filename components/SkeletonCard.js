export default function SkeletonCard() {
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