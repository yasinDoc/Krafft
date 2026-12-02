'use client'

// Last-resort boundary when the root layout itself fails. Must render <html>.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#faf7f2', color: '#1a1612', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontFamily: 'Georgia, serif' }}>Krafft is having trouble</h1>
          <p>Please try again in a moment. Reference: {error.digest ?? 'unknown'}</p>
          <button onClick={reset} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 999, border: 0, background: '#c4542b', color: '#fff' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
