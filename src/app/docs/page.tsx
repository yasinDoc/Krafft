// src/app/docs/page.tsx
'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Skeleton, { SkeletonText, SkeletonCard } from '@/components/ui/Skeleton'
import Spinner from '@/components/ui/Spinner'

export default function DocsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
      <h1 className="text-3xl font-bold text-gray-900">UI Components Documentation</h1>

      {/* Button */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Button</h2>
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
          </div>
          <div className="flex gap-2">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      {/* Input */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Input</h2>
        <div className="space-y-4 max-w-md">
          <Input
            label="Email"
            type="email"
            placeholder="Enter your email"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Enter password"
            error="Password is required"
          />
        </div>
      </section>

      {/* Badge */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Badge</h2>
        <div className="flex gap-2">
          <Badge variant="primary">Primary</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Danger</Badge>
        </div>
        <div className="flex gap-2">
          <Badge size="sm">Small</Badge>
          <Badge size="md">Medium</Badge>
        </div>
      </section>

      {/* Modal */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Modal</h2>
        <Button onClick={() => setIsModalOpen(true)}>Open Modal</Button>
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Example Modal"
        >
          <p className="text-gray-600">
            This is an example modal content. You can put any content here.
          </p>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => setIsModalOpen(false)}>Close</Button>
            <Button variant="primary">Confirm</Button>
          </div>
        </Modal>
      </section>

      {/* Loading Components */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Loading Components</h2>

        <div className="space-y-2">
          <h3 className="text-lg font-medium">Spinner</h3>
          <div className="flex gap-4">
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
            <Spinner color="white" className="bg-teal-600 p-2 rounded" />
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-medium">Skeleton</h3>
          <div className="space-y-4">
            <SkeletonText lines={3} />
            <Skeleton variant="rectangular" width={200} height={100} />
            <Skeleton variant="circular" width={50} height={50} />
            <SkeletonCard />
          </div>
        </div>
      </section>
    </div>
  )
}