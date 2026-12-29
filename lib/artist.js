// small helpers about a single artist object from the API

export const REASONS = [
  { key: 'too_mainstream', label: 'Too mainstream' },
  { key: 'wrong_vibe', label: 'Wrong vibe' },
  { key: 'not_my_sound', label: 'Not my sound' }
]

// stable id for an artist, even if Deezer couldn't find them
export function artistKey(a) {
  return a.deezerId || `n:${String(a.name).toLowerCase()}`
}

// what we store in the taste profile when the user likes or dislikes
export function ratingPayload(a) {
  return {
    deezerId: artistKey(a),
    name: a.name,
    fanCount: typeof a.fans === 'number' ? a.fans : 0,
    track: a.previewTitle || a.tracks?.[0]?.title || '',
    tags: [a.genre, a.vibe].filter(Boolean)
  }
}

// the share card needs a verified fan count and a photo
export function canShareGem(a) {
  return !!(a.onDeezer && typeof a.fans === 'number' && (a.imageXl || a.image))
}

export function gemFromArtist(a) {
  return {
    name: a.name,
    fans: a.fans,
    track: a.previewTitle || a.tracks?.[0]?.title || '',
    image: a.imageXl || a.image,
    imageFallback: a.image
  }
}