import { forwardRef, TextareaHTMLAttributes } from 'react'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  className?: string
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({ label, error, className = '', ...props }, ref) => {
  const textareaStyles = `w-full px-3 py-2 border rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 transition-colors resize-vertical font-sans ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500/20'} ${props.disabled ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''} ${className}`

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <textarea ref={ref} className={textareaStyles} {...props} />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
})

Textarea.displayName = 'Textarea'

export default Textarea
