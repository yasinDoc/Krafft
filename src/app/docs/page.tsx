// src/app/docs/page.tsx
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
import Link from 'next/link'

export default function DocsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('fashion')
  const [textareaValue, setTextareaValue] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])

  const categoryOptions = [
    { value: 'fashion', label: '👗 Fashion' },
    { value: 'beauty', label: '💄 Beauty' },
    { value: 'handcraft', label: '🎨 Handcraft' }
  ]

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">UI Components Documentation</h1>
          <p className="text-gray-600 mt-1">Comprehensive guide to Krafft UI component library</p>
        </div>
        <Link 
          href="/docs/responsive" 
          className="text-teal-600 hover:text-teal-700 underline text-sm"
        >
          Responsive Guide →
        </Link>
      </div>

      {/* Button */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Button</h2>
        <div className="space-y-2">
          <div className="flex gap-2 flex-wrap">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
          </div>
          <div className="flex gap-2 flex-wrap">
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
        <div className="flex gap-2 flex-wrap">
          <Badge variant="primary">Primary</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Danger</Badge>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Badge size="sm">Small</Badge>
          <Badge size="md">Medium</Badge>
        </div>
      </section>

      {/* Select */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Select</h2>
        <div className="max-w-md">
          <Select
            label="Category"
            options={categoryOptions}
            value={selectedCategory}
            onChange={(value) => setSelectedCategory(String(value))}
            placeholder="Choose a category"
          />
        </div>
      </section>

      {/* Textarea */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Textarea</h2>
        <div className="max-w-md">
          <Textarea
            label="Product Description"
            placeholder="Enter product description"
            rows={5}
            maxLength={500}
            value={textareaValue}
            onChange={(e) => setTextareaValue(e.target.value)}
          />
        </div>
      </section>

      {/* FileUpload */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">FileUpload</h2>
        <div className="max-w-md">
          <FileUpload
            label="Product Images"
            accept="image/*"
            multiple={true}
            maxFiles={5}
            maxSize={5 * 1024 * 1024}
            onFilesChange={(files) => setUploadedFiles(files)}
          />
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
          <div className="mt-4 flex gap-2 flex-wrap">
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
          <div className="flex gap-4 flex-wrap items-center">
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

      {/* Component Sizes Table */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-800">Component API Reference</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left">Component</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Key Props</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Common Usage</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono">Button</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">variant, size, disabled, onClick</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">CTAs, form submission</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-mono">Input</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">type, label, error, maxLength</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Forms, search, login</td>
              </tr>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono">Select</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">options, label, value, onChange</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Category, filter dropdowns</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-mono">Textarea</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">rows, maxLength, label, error</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Descriptions, long text</td>
              </tr>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono">FileUpload</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">accept, multiple, maxSize, maxFiles</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Image upload, documents</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-mono">Modal</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">isOpen, onClose, title, size</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Dialogs, confirmations</td>
              </tr>
              <tr>
                <td className="border border-gray-300 px-4 py-2 font-mono">Badge</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">variant, size</td>
                <td className="border border-gray-300 px-4 py-2 text-xs">Tags, labels, status</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}