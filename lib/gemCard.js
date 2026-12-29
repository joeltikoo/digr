// draws the "Single Gem" share card onto a canvas

export const SITE_URL = 'digr.cc.cd'
const ACCENT = '#d4f542' // 6-digit hex
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const W = 1080

export const FORMATS = {
  post: { label: 'post', h: 1350, photo: 700, top: 110 },
  story: { label: 'story', h: 1920, photo: 860, top: 290 }
}

export function gemTier(fans) {
  if (fans < 1000) return { name: 'GHOST', range: '< 1,000 fans' }
  if (fans < 5000) return { name: 'DEEP CUT', range: '< 5,000 fans' }
  if (fans < 25000) return { name: 'HIDDEN GEM', range: '< 25,000 fans' }
  if (fans < 100000) return { name: 'UNDERGROUND', range: '< 100,000 fans' }
  return { name: 'RISING', range: '100,000+ fans' }
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gem'
}

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1)
  return t.trimEnd() + '…'
}

export async function renderGem(gem, formatKey) {
  const f = FORMATS[formatKey]
  const H = f.h
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const tier = gemTier(gem.fans)

  // background + glow behind the photo
  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, W, H)
  const px = (W - f.photo) / 2
  const cy = f.top + f.photo / 2
  const glow = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, f.photo * 0.95)
  glow.addColorStop(0, ACCENT)
  glow.addColorStop(1, ACCENT + '00')
  ctx.globalAlpha = 0.16
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 1

  // photo (square crop, rounded)
  let img = await loadImage(`/api/img?url=${encodeURIComponent(gem.image)}`)
  if (!img && gem.imageFallback && gem.imageFallback !== gem.image) {
    img = await loadImage(`/api/img?url=${encodeURIComponent(gem.imageFallback)}`)
  }
  ctx.save()
  roundRectPath(ctx, px, f.top, f.photo, f.photo, 36)
  ctx.clip()
  if (img) {
    const s = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, px, f.top, f.photo, f.photo)
  } else {
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(px, f.top, f.photo, f.photo)
    ctx.fillStyle = '#555555'
    ctx.font = `800 220px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText((gem.name[0] || '?').toUpperCase(), W / 2, cy + 76)
  }
  ctx.restore()
  roundRectPath(ctx, px, f.top, f.photo, f.photo, 36)
  ctx.strokeStyle = '#2a2a2a'
  ctx.lineWidth = 3
  ctx.stroke()

  const bottom = f.top + f.photo
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // tier badge
  ctx.font = `800 28px ${FONT}`
  const badgeW = ctx.measureText(tier.name).width + 64
  const badgeY = bottom + 44
  roundRectPath(ctx, (W - badgeW) / 2, badgeY, badgeW, 64, 32)
  ctx.fillStyle = ACCENT
  ctx.fill()
  ctx.fillStyle = '#0a0a0a'
  ctx.fillText(tier.name, W / 2, badgeY + 42)

  // artist name (shrinks to fit)
  let size = 92
  ctx.font = `800 ${size}px ${FONT}`
  while (size > 48 && ctx.measureText(gem.name).width > 920) {
    size -= 4
    ctx.font = `800 ${size}px ${FONT}`
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillText(fitText(ctx, gem.name, 920), W / 2, bottom + 200)

  // exact fan count
  ctx.font = `600 34px ${FONT}`
  ctx.fillStyle = '#b0b0b0'
  const fanWord = gem.fans === 1 ? 'fan' : 'fans'
  ctx.fillText(`${gem.fans.toLocaleString('en-US')} ${fanWord} on Deezer`, W / 2, bottom + 262)

  // liked track
  if (gem.track) {
    ctx.strokeStyle = '#222222'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(W / 2 - 60, bottom + 306)
    ctx.lineTo(W / 2 + 60, bottom + 306)
    ctx.stroke()

    ctx.font = `700 22px ${FONT}`
    ctx.fillStyle = '#777777'
    ctx.fillText('LIKED TRACK', W / 2, bottom + 362)

    ctx.font = `600 46px ${FONT}`
    ctx.fillStyle = '#f2f2f2'
    ctx.fillText(fitText(ctx, gem.track, 880), W / 2, bottom + 420)
  }

  // watermark
  ctx.textAlign = 'right'
  ctx.font = `700 28px ${FONT}`
  ctx.fillStyle = '#777777'
  ctx.fillText(SITE_URL, W - 64, H - 52)

  return canvas
}