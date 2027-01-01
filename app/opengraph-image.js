import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'DIGR: find music you have never heard of'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const logo = await readFile(join(process.cwd(), 'public', 'digr_logo_circle.png'))
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0a0a',
          color: '#ffffff'
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={200} height={200} style={{ borderRadius: 100 }} alt={alt} />
        <div style={{ display: 'flex', fontSize: 150, fontWeight: 800, color: '#d4f542', letterSpacing: -5, marginTop: 20 }}>
          DIGR
        </div>
        <div style={{ display: 'flex', fontSize: 44, marginTop: 4 }}>
          find music you&apos;ve never heard of
        </div>
      </div>
    ),
    { ...size }
  )
}