import { ImageResponse } from 'next/og'
import { site } from '@/lib/site'

export const alt = `${site.name} — ${site.tagline}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: 'linear-gradient(135deg, #1a1612 0%, #2a211a 60%, #3a2418 100%)',
          color: '#faf7f2',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: '#c8a882', textTransform: 'uppercase' }}>{site.tagline}</div>
        <div style={{ fontSize: 140, fontWeight: 700, marginTop: 20, display: 'flex' }}>
          Krafft<span style={{ color: '#c4542b' }}>.</span>
        </div>
        <div style={{ fontSize: 40, marginTop: 10, color: 'rgba(250,247,242,0.75)' }}>Find something no one else has.</div>
      </div>
    ),
    size,
  )
}
