// src/components/ui/Textarea.tsx
import { forwardRef } from 'react'

interface TextareaProps {
  label?: string
  placeholder?: string
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  error?: string
  disabled?: boolean
  required?: boolean
  rows?: number
  maxLength?: number
  minLength?: number
  className?: string
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  required = false,
  rows = 4,
  maxLength,
  minLength,
  className = '',
  ...props
}, ref) => {
  const baseStyles = 'w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors resize-vertical font-sans'
  const normalStyles = 'border-gray-300 focus:border-teal-500 focus:ring-teal-500/20'
  const errorStyles = 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
  const disabledStyles = 'bg-gray-100 text-gray-500 cursor-not-allowed'

  const textareaStyles = `${baseStyles} ${error ? errorStyles : normalStyles} ${disabled ? disabledStyles : ''} ${className}`

  const charCount = value ? value.length : 0

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        rows={rows}
        maxLength={maxLength}
        minLength={minLength}
        className={textareaStyles}
        {...props}
      />
      <div className="flex justify-between items-start">
        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}
        {maxLength && (
          <p className={`text-sm ml-auto ${charCount === maxLength ? 'text-red-600' : 'text-gray-500'}`}>
            {charCount}/{maxLength}
          </p>
        )}
      </div>
    </div>
  )
})

Textarea.displayName = 'Textarea'

export default Textarea