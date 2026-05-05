import React from 'react'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary'
}

export default function Button({ variant = 'primary', children, ...rest }: Props) {
  const base = 'px-4 py-2 rounded'
  const styles = variant === 'primary' ? 'background:#14b8a6;color:#fff' : 'background:#eee;color:#111'
  return (
    <button {...rest} style={{ ...{ border: 0 }, ...rest.style }} className={base}>
      <span style={{ padding: '0 6px' }}>{children}</span>
    </button>
  )
}
