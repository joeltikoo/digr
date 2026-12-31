'use client'

import { useMemo, useSyncExternalStore } from 'react'
import {
  KEY,
  parseTasteProfile,
  recordFeedback,
  clearFeedback,
  clearTasteProfile,
  recordSeen
} from '../lib/tasteProfile'
import { artistKey, ratingPayload } from '../lib/artist'

const listeners = new Set()
const emit = () => listeners.forEach(l => l())

function subscribe(callback) {
  listeners.add(callback)
  window.addEventListener('storage', callback)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', callback)
  }
}

function getRaw() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const getServerRaw = () => null

export default function useTaste() {
  const raw = useSyncExternalStore(subscribe, getRaw, getServerRaw)
  const profile = useMemo(() => parseTasteProfile(raw), [raw])

  function toggleLike(a) {
    const key = artistKey(a)
    if (profile.liked.some(x => x.deezerId === key)) {
      clearFeedback(key)
    } else {
      recordFeedback('like', ratingPayload(a))
    }
    emit()
  }

  function toggleDislike(a) {
    const key = artistKey(a)
    if (profile.disliked.some(x => x.deezerId === key)) {
      clearFeedback(key)
    } else {
      recordFeedback('dislike', ratingPayload(a))
    }
    emit()
  }

  function setReason(a, reason) {
    recordFeedback('dislike', ratingPayload(a), reason)
    emit()
  }

  function markSeen(artists) {
    recordSeen(artists.map(a => ({ deezerId: artistKey(a), name: a.name })))
    emit()
  }

  function resetTaste() {
    clearTasteProfile()
    emit()
  }

  return { profile, toggleLike, toggleDislike, setReason, markSeen, resetTaste }
}