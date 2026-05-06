// src/components/ui/Select.tsx
import { forwardRef } from 'react'

interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

interface SelectProps {
  label?: string
  placeholder?: string
  options: SelectOption[]
  value?: string | number
  onChange?: (value: string | number) => void
  error?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  disabled = false,
  required = false,
  className = '',
  ...props
}, ref) => {
  const baseStyles = 'w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors appearance-none'
  const normalStyles = 'border-gray-300 focus:border-teal-500 focus:ring-teal-500/20 bg-white'
  const errorStyles = 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-white'
  const disabledStyles = 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200'

  const selectStyles = `${baseStyles} ${error ? errorStyles : normalStyles} ${disabled ? disabledStyles : ''} ${className}`

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          disabled={disabled}
          required={required}
          className={selectStyles}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        {/* Custom Dropdown Arrow */}
        <svg
          className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  )
})

Select.displayName = 'Select'

export default Select