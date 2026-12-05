'use client'

import * as React from 'react'
import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from './button'
import { cn } from './utils'

type FieldProps = {
  label: string
  name: string
  error?: string
  hint?: React.ReactNode
  className?: string
  children?: React.ReactNode
  optional?: boolean | string
}

/** Label + control + hint/error, wired up for accessibility. */
export function Field({ label, name, error, hint, className, children, optional }: FieldProps) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined
  const child = React.isValidElement<React.HTMLAttributes<HTMLElement> & { id?: string }>(children)
    ? React.cloneElement(children, {
        id: children.props.id ?? name,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
      })
    : children
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={name} className="block text-sm font-medium text-ink">
        {label}
        {optional && (
          <span className="ml-1 font-normal text-muted">{typeof optional === 'string' ? optional : '(optional)'}</span>
        )}
      </label>
      {child}
      {error ? (
        <p id={`${name}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn('field-input', className)} {...props} />
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea className={cn('field-input h-auto min-h-28 py-3 leading-6', className)} {...props} />
}

export function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return <select className={cn('field-input appearance-auto pr-8', className)} {...props} />
}

/** Submit button that shows a spinner while its form's action is pending. */
export function SubmitButton({ children, pendingText, ...props }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </Button>
  )
}

export function FormMessage({ state }: { state: { ok: boolean; error?: string; message?: string } | null }) {
  if (!state) return null
  if (!state.ok && state.error)
    return (
      <div role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
        {state.error}
      </div>
    )
  if (state.ok && state.message)
    return (
      <div role="status" className="rounded-xl border border-sage/20 bg-sage-soft px-4 py-3 text-sm text-sage">
        {state.message}
      </div>
    )
  return null
}
