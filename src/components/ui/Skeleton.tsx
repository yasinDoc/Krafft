import { CSSProperties } from 'react'

type SkeletonVariant = 'text' | 'rectangular' | 'circular'

interface SkeletonProps {
  className?: string
  variant?: SkeletonVariant
  width?: string | number
  height?: string | number
}

export default function Skeleton({ className = '', variant = 'text', width, height }: SkeletonProps) {
  const variantStyles: Record<SkeletonVariant, string> = {
    text: 'rounded',
    rectangular: 'rounded-md',
    circular: 'rounded-full'
  }

  const style: CSSProperties = {}
  if (width !== undefined) style.width = typeof width === 'number' ? `${width}px` : width
  if (height !== undefined) style.height = typeof height === 'number' ? `${height}px` : height

  return (
    <div
      className={`animate-pulse bg-gray-200 ${variantStyles[variant]} ${className}`}
      style={style}
    />
  )
}

export function SkeletonText({ lines = 1, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} variant="text" height={16} />
      ))}
    </div>
  )
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`space-y-3 ${className}`}>
      <Skeleton variant="rectangular" height={200} />
      <SkeletonText lines={2} />
      <Skeleton variant="rectangular" width={100} height={32} />
    </div>
  )
}
