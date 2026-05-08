// src/app/docs/components/page.tsx
'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Skeleton, { SkeletonText, SkeletonCard } from '@/components/ui/Skeleton'
import Spinner from '@/components/ui/Spinner'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import FileUpload from '@/components/ui/FileUpload'

export default function ComponentsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [textareaValue, setTextareaValue] = useState('')
  const [selectedValue, setSelectedValue] = useState('')

  const selectOptions = [
    { value: 'fashion', label: 'Fashion' },
    { value: 'beauty', label: 'Beauty' },
    { value: 'handcraft', label: 'Handcraft' }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">UI Components Library</h1>
          <p className="text-lg text-gray-600">
            A comprehensive collection of reusable UI components built with Tailwind CSS and TypeScript.
            All components are fully responsive, accessible, and follow consistent design patterns.
          </p>
        </div>

        {/* Buttons */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Buttons</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Variants</h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary">Primary Button</Button>
                  <Button variant="secondary">Secondary Button</Button>
                  <Button variant="outline">Outline Button</Button>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Sizes</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary" size="sm">Small</Button>
                  <Button variant="primary" size="md">Medium</Button>
                  <Button variant="primary" size="lg">Large</Button>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">States</h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary" disabled>Disabled</Button>
                  <Button variant="primary">
                    <Spinner size="sm" className="mr-2" />
                    Loading
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Form Components */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Form Components</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Input</h3>
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="Enter your email"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  required
                />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Select</h3>
                <Select
                  label="Category"
                  placeholder="Select a category"
                  options={selectOptions}
                  value={selectedValue}
                  onChange={(e) => setSelectedValue(e.target.value)}
                />
              </div>
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-800 mb-3">Textarea</h3>
              <Textarea
                label="Description"
                placeholder="Enter a detailed description"
                rows={4}
                value={textareaValue}
                onChange={(e) => setTextareaValue(e.target.value)}
              />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-800 mb-3">File Upload</h3>
              <FileUpload
                label="Product Images"
                accept="image/*"
                multiple
                maxFiles={5}
                onFilesChange={(files) => console.log('Files selected:', files)}
              />
            </div>
          </div>
        </section>

        {/* Badges */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Badges</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Variants</h3>
                <div className="flex flex-wrap gap-3">
                  <Badge variant="primary">Primary</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="success">Success</Badge>
                  <Badge variant="warning">Warning</Badge>
                  <Badge variant="danger">Danger</Badge>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Sizes</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="primary" size="sm">Small</Badge>
                  <Badge variant="primary" size="md">Medium</Badge>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Loading States */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Loading States</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Spinner</h3>
                <div className="flex items-center gap-4">
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <Spinner size="lg" />
                  <Spinner size="md" color="white" className="bg-teal-600 p-2 rounded" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3">Skeleton Loading</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Skeleton variant="circular" width={40} height={40} />
                    <div className="space-y-2">
                      <Skeleton variant="text" width={200} height={16} />
                      <Skeleton variant="text" width={150} height={14} />
                    </div>
                  </div>
                  <SkeletonText lines={3} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modal */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Modal</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              Open Modal
            </Button>
            <Modal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              title="Example Modal"
              size="md"
            >
              <div className="space-y-4">
                <p className="text-gray-600">
                  This is an example modal dialog. It includes proper focus management,
                  keyboard navigation (ESC to close), and responsive sizing.
                </p>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={() => setIsModalOpen(false)}>
                    Confirm
                  </Button>
                </div>
              </div>
            </Modal>
          </div>
        </section>

        {/* Responsive Grid Demo */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Responsive Grid</h2>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <p className="text-gray-600 mb-4">
              This grid demonstrates responsive behavior. Resize your browser to see the columns adapt.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-teal-50 border border-teal-200 rounded-lg p-4 text-center">
                  <div className="w-12 h-12 bg-teal-200 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-teal-700 font-semibold">{i + 1}</span>
                  </div>
                  <p className="text-sm text-teal-700">Grid Item</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}