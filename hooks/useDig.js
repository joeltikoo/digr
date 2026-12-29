'use client'

import { useState } from 'react'
import { getTasteProfile, buildPromptContext, getExcludeNames } from '../lib/tasteProfile'
import { artistKey } from '../lib/artist'

async function requestArtists(body) {
  const res = await fetch('/api/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = await res.json()
  return { status: res.status, data }
}

// owns the results list: running a dig and swapping single cards
export default function useDig({ onSeen }) {
  const [results, setResults] = useState([])
  const [lastQuery, setLastQuery] = useState(null)
  const [loading, setLoading] = useState(false)
  const [swappingKey, setSwappingKey] = useState(null)
  const [error, setError] = useState('')

  // query = { vibe, seeds, refs }
  async function dig(query) {
    if (!query.vibe && !query.seeds && !query.refs) return
    setLoading(true)
    setResults([])
    setError('')
    try {
      const p = getTasteProfile()
      const { status, data } = await requestArtists({
        ...query,
        tasteContext: buildPromptContext(p),
        exclude: getExcludeNames(p, 60)
      })
      if (status === 429) {
        setError(data.error)
        return
      }
      if (data.error) throw new Error(data.error)
      if (!data.artists || data.artists.length === 0) {
        setError('no new artists found, try changing the vibe a little')
        return
      }
      setResults(data.artists)
      setLastQuery(query)
      onSeen(data.artists)
    } catch {
      setError('something went wrong, try again')
    } finally {
      setLoading(false)
    }
  }

  // replace one disliked card with a fresh artist, without re-running the whole dig
  async function swap(artist) {
    if (!lastQuery) return
    const key = artistKey(artist)
    setSwappingKey(key)
    setError('')
    try {
      const p = getTasteProfile()
      const names = [...new Set([...getExcludeNames(p, 60), ...results.map(r => r.name)])]
      const { status, data } = await requestArtists({
        ...lastQuery,
        tasteContext: buildPromptContext(p),
        exclude: names,
        count: 1
      })
      if (status === 429) {
        setError(data.error)
        return
      }
      if (data.error) throw new Error(data.error)
      const next = data.artists?.[0]
      if (!next) throw new Error('no swap found')
      setResults(prev => prev.map(r => (artistKey(r) === key ? next : r)))
      onSeen([next])
    } catch {
      setError("couldn't find a swap, try again")
    } finally {
      setSwappingKey(null)
    }
  }

  return { results, loading, error, swappingKey, dig, swap }
}