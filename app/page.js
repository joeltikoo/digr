'use client'

import Image from 'next/image'
import { useState, useSyncExternalStore, useEffect } from 'react'
import useTheme from '../hooks/useTheme'
import useTaste from '../hooks/useTaste'
import useDig from '../hooks/useDig'
import { hasTasteData } from '../lib/tasteProfile'
import { artistKey, gemFromArtist } from '../lib/artist'
import ThemeToggle from '../components/ThemeToggle'
import SearchForm from '../components/SearchForm'
import SkeletonCard from '../components/SkeletonCard'
import ArtistCard from '../components/ArtistCard'
import GemShareModal from '../components/GemShareModal'

// reads ?seed=Name from the URL (shared gem links open with the artist prefilled)
const noopSubscribe = () => () => {}
const getSeedParam = () =>
  (new URLSearchParams(window.location.search).get('seed') || '').slice(0, 100)
const getServerSeedParam = () => ''

export default function Home() {
  const [theme, toggleTheme] = useTheme()
  const { profile, toggleLike, toggleDislike, setReason, markSeen, resetTaste } = useTaste()
  const { results, loading, error, swappingKey, dig, swap } = useDig({ onSeen: markSeen })

  const seedParam = useSyncExternalStore(noopSubscribe, getSeedParam, getServerSeedParam)
  const [vibe, setVibe] = useState('')
  const [seedsEdit, setSeedsEdit] = useState(null) // stays null until the user types
  const [refs, setRefs] = useState('')
  const [gem, setGem] = useState(null)
  const seeds = seedsEdit ?? seedParam

  // links from shared gem cards open with the artist prefilled
  useEffect(() => {
    const seed = new URLSearchParams(window.location.search).get('seed')
    if (seed) setSeeds(seed.slice(0, 100))
  }, [])

  return (
    <main className="min-h-screen" style={{backgroundColor: 'var(--color-bg)', color: 'var(--color-text)'}}>
      {/* NAV */}
      <nav className="border-b px-6 py-4 flex justify-between items-center" style={{borderColor: 'var(--color-border)'}}>
        <span className="flex items-center gap-2 font-bold text-lg tracking-tight">
        <Image src="/digr_logo_circle.png" alt="" width={28} height={28} className="rounded-full" />
        DIGR
        </span>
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

      {/* FORM + RESULTS */}
      <section className="max-w-2xl mx-auto px-6 pb-16">
        <SearchForm
          vibe={vibe}
          seeds={seeds}
          refs={refs}
          onVibe={setVibe}
          onSeeds={setSeedsEdit}
          onRefs={setRefs}
          onDig={() => dig({ vibe, seeds, refs })}
          loading={loading}
          hasResults={results.length > 0}
          showReset={hasTasteData(profile)}
          onReset={resetTaste}
          error={error}
        />

        {loading && (
          <div className="mt-10 flex flex-col gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {results.length > 0 && (
          <div className="mt-10 flex flex-col gap-5">
            <p className="text-sm" style={{color: 'var(--color-muted)'}}>{results.length} artists found</p>
            {results.map(a => {
              const key = artistKey(a)
              return (
                <ArtistCard
                  key={key}
                  artist={a}
                  liked={profile.liked.some(x => x.deezerId === key)}
                  dislikeEntry={profile.disliked.find(x => x.deezerId === key)}
                  swapping={swappingKey === key}
                  onLike={() => toggleLike(a)}
                  onDislike={() => toggleDislike(a)}
                  onReason={reason => setReason(a, reason)}
                  onSwap={() => swap(a)}
                  onShare={() => setGem(gemFromArtist(a))}
                />
              )
            })}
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
              <p className="text-sm" style={{color: 'var(--color-muted)'}}>like what you hear, skip what you don&apos;t, and share your best finds</p>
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

      {gem && <GemShareModal gem={gem} onClose={() => setGem(null)} />}
    </main>
  )
}
