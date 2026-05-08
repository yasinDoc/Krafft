// src/app/docs/responsive.tsx
export const metadata = {
  title: 'Responsive Design Guide | Krafft',
  description: 'Mobile-first responsive design patterns and utilities'
}

export default function ResponsiveDocsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Responsive Design Guide</h1>
        <p className="text-gray-600 mt-2">Mobile-first design patterns and best practices for Krafft UI components</p>
      </div>

      {/* Breakpoints */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Tailwind Breakpoints</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left">Breakpoint</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Min Width</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Use Case</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">Default (Mobile)</td>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">&lt; 640px</td>
                <td className="border border-gray-300 px-4 py-2">Phones (portrait)</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">sm</td>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">640px+</td>
                <td className="border border-gray-300 px-4 py-2">Phones (landscape)</td>
              </tr>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">md</td>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">768px+</td>
                <td className="border border-gray-300 px-4 py-2">Tablets</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">lg</td>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">1024px+</td>
                <td className="border border-gray-300 px-4 py-2">Small desktops</td>
              </tr>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">xl</td>
                <td className="border border-gray-300 px-4 py-2 font-mono text-sm">1280px+</td>
                <td className="border border-gray-300 px-4 py-2">Desktops</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Component Responsive Patterns */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Component Responsive Patterns</h2>
        
        <div className="space-y-6">
          {/* Button */}
          <div className="border-l-4 border-teal-600 pl-4">
            <h3 className="text-lg font-semibold text-gray-900">Button</h3>
            <p className="text-gray-600 text-sm mt-1">Automatically responsive via size prop</p>
            <div className="bg-gray-50 p-4 mt-3 rounded font-mono text-sm">
              <code>{`<Button size="sm">Mobile</Button>  // Full width on mobile
<Button size="md">Tablet</Button>    // Normal on tablet
<Button size="lg">Desktop</Button>   // Large on desktop`}</code>
            </div>
          </div>

          {/* Input/Textarea/Select */}
          <div className="border-l-4 border-teal-600 pl-4">
            <h3 className="text-lg font-semibold text-gray-900">Form Components (Input, Textarea, Select)</h3>
            <p className="text-gray-600 text-sm mt-1">Always full-width within containers, containers control responsive layout</p>
            <div className="bg-gray-50 p-4 mt-3 rounded font-mono text-sm">
              <code>{`// Mobile: Single column
<div className="space-y-4">
  <Input label="Email" />
  <Input label="Password" />
</div>

// Desktop: Two columns
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Input label="First Name" />
  <Input label="Last Name" />
</div>`}</code>
            </div>
          </div>

          {/* FileUpload */}
          <div className="border-l-4 border-teal-600 pl-4">
            <h3 className="text-lg font-semibold text-gray-900">FileUpload</h3>
            <p className="text-gray-600 text-sm mt-1">Image grid adjusts from 2 cols (mobile) to 4 cols (desktop)</p>
            <div className="bg-gray-50 p-4 mt-3 rounded font-mono text-sm">
              <code>{`// Internally responsive grid:
grid-cols-2 sm:grid-cols-3 md:grid-cols-4`}</code>
            </div>
          </div>

          {/* Modal */}
          <div className="border-l-4 border-teal-600 pl-4">
            <h3 className="text-lg font-semibold text-gray-900">Modal</h3>
            <p className="text-gray-600 text-sm mt-1">Responsive width with mobile margin</p>
            <div className="bg-gray-50 p-4 mt-3 rounded font-mono text-sm">
              <code>{`// Sizes: sm, md, lg, xl
<Modal size="lg" className="w-full mx-4">
  Content scales from mobile to desktop
</Modal>`}</code>
            </div>
          </div>
        </div>
      </section>

      {/* Common Patterns */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Common Responsive Patterns</h2>
        
        <div className="space-y-4">
          {/* Pattern 1: Container */}
          <div className="border border-gray-200 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2">Max Width Container</h3>
            <p className="text-sm text-gray-600 mb-2">Always use max-w container for content</p>
            <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs overflow-x-auto">
{`<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
  Content here
</div>`}
            </pre>
          </div>

          {/* Pattern 2: Grid */}
          <div className="border border-gray-200 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2">Responsive Grid</h3>
            <p className="text-sm text-gray-600 mb-2">Adjust columns based on screen size</p>
            <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs overflow-x-auto">
{`<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>`}
            </pre>
          </div>

          {/* Pattern 3: Flex Stack */}
          <div className="border border-gray-200 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2">Responsive Flex</h3>
            <p className="text-sm text-gray-600 mb-2">Stack on mobile, row on desktop</p>
            <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs overflow-x-auto">
{`<div className="flex flex-col md:flex-row gap-4">
  <div className="flex-1">Left side</div>
  <div className="flex-1">Right side</div>
</div>`}
            </pre>
          </div>

          {/* Pattern 4: Hidden on Breakpoint */}
          <div className="border border-gray-200 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2">Show/Hide Based on Screen Size</h3>
            <p className="text-sm text-gray-600 mb-2">Different UI for different devices</p>
            <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs overflow-x-auto">
{`<nav className="hidden md:flex">  {/* Desktop nav */}</nav>
<button className="md:hidden">     {/* Mobile hamburger */}</button>`}
            </pre>
          </div>
        </div>
      </section>

      {/* Testing */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Testing Responsive Design</h2>
        
        <div className="space-y-3">
          <div className="bg-blue-50 border border-blue-200 p-4 rounded">
            <h3 className="font-semibold text-blue-900 mb-2">💻 Chrome DevTools</h3>
            <p className="text-sm text-blue-800">Press <code className="bg-white px-2 py-1 rounded">F12</code> → Click device toggle → Select device</p>
          </div>

          <div className="bg-green-50 border border-green-200 p-4 rounded">
            <h3 className="font-semibold text-green-900 mb-2">📱 Real Device Testing</h3>
            <p className="text-sm text-green-800">Test on actual iPhone and Android devices. Use <code className="bg-white px-2 py-1 rounded">ngrok</code> to access localhost on phone.</p>
          </div>

          <div className="bg-purple-50 border border-purple-200 p-4 rounded">
            <h3 className="font-semibold text-purple-900 mb-2">📏 Responsive Sizes to Test</h3>
            <p className="text-sm text-purple-800">
              iPhone SE (375px) → iPhone 14 (390px) → iPad (768px) → Desktop (1280px)
            </p>
          </div>
        </div>
      </section>

      {/* Best Practices */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Best Practices</h2>
        
        <ul className="space-y-2">
          <li className="flex gap-3">
            <span className="text-teal-600 font-bold">✓</span>
            <span><strong>Mobile First:</strong> Start with mobile styles, then add breakpoints for larger screens</span>
          </li>
          <li className="flex gap-3">
            <span className="text-teal-600 font-bold">✓</span>
            <span><strong>Touch Friendly:</strong> Min 48px tap targets on mobile (our buttons are 44px+)</span>
          </li>
          <li className="flex gap-3">
            <span className="text-teal-600 font-bold">✓</span>
            <span><strong>Performance:</strong> Load only necessary images for screen size</span>
          </li>
          <li className="flex gap-3">
            <span className="text-teal-600 font-bold">✓</span>
            <span><strong>Spacing:</strong> Use consistent padding (px-4 mobile, px-6 desktop)</span>
          </li>
          <li className="flex gap-3">
            <span className="text-teal-600 font-bold">✓</span>
            <span><strong>Typography:</strong> Scale font sizes responsively (text-base mobile, text-lg desktop)</span>
          </li>
        </ul>
      </section>
    </div>
  )
}