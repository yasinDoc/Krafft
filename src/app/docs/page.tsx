// src/app/docs/page.tsx
import Link from 'next/link'

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Component Documentation</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/docs/components"
            className="block p-6 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-2">UI Components</h2>
            <p className="text-gray-600">Explore our complete UI component library with interactive examples.</p>
          </Link>
          <Link
            href="/docs/responsive"
            className="block p-6 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Responsive Design</h2>
            <p className="text-gray-600">Learn about our responsive design patterns and breakpoints.</p>
          </Link>
        </div>
      </div>
    </div>
  )
}