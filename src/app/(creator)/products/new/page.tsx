'use client'

import type { ChangeEvent, FormEvent } from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { uploadImageToCloudinary } from '../../../../lib/cloudinary'
import { productCategories, productStatuses, saveCreatorProduct } from '../../../../lib/products'

export default function NewProductPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState<(typeof productCategories)[number]>('handcraft')
  const [stock, setStock] = useState('')
  const [status, setStatus] = useState<(typeof productStatuses)[number]>('draft')
  const [images, setImages] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (!files.length) {
      return
    }

    if (images.length + files.length > 5) {
      setError('You can upload up to 5 images per product.')
      return
    }

    setError(null)
    setUploadingImages(true)

    try {
      const uploadedImages: string[] = []

      for (const file of files) {
        const imageUrl = await uploadImageToCloudinary(file)
        uploadedImages.push(imageUrl)
      }

      setImages((current) => [...current, ...uploadedImages])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload images.')
    } finally {
      setUploadingImages(false)
    }
  }

  const removeImage = (indexToRemove: number) => {
    setImages((current) => current.filter((_, index) => index !== indexToRemove))
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Product title is required.')
      return
    }

    if (!price.trim() || Number.isNaN(Number(price))) {
      setError('Enter a valid price.')
      return
    }

    setLoading(true)

    try {
      await saveCreatorProduct({ title, description, price, category, stock, status, images })
      router.push('/creator/products')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the product.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="space-y-2 border-b border-stone-200 pb-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">New product</p>
          <h1 className="text-3xl font-display font-semibold text-ink">Add a listing</h1>
          <p className="max-w-2xl text-sm leading-6 text-stone">
            This form is ready for the CRUD and upload wiring that will come next.
          </p>
        </div>

        <form className="mt-6 space-y-5" onSubmit={onSubmit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-medium text-ink">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                placeholder="Product title"
                required
              />
            </label>

            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-medium text-ink">Description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-28 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                placeholder="What makes this item special?"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-ink">Price (Tk)</span>
              <input
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                inputMode="decimal"
                type="number"
                min="0"
                step="0.01"
                placeholder="1200"
                required
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-ink">Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as (typeof productCategories)[number])}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
              >
                {productCategories.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-ink">Stock</span>
              <input
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                inputMode="numeric"
                type="number"
                min="0"
                placeholder="10"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-ink">Status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as (typeof productStatuses)[number])}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
              >
                {productStatuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-ink">Product images</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="block w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-ink file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-medium file:text-cream hover:file:bg-umber"
              />
              <p className="text-xs text-stone">Upload up to 5 images. Files are sent to Cloudinary and stored as secure URLs.</p>
            </label>

            {images.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {images.map((imageUrl, index) => (
                  <div key={imageUrl} className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
                    <img src={imageUrl} alt={`Uploaded product image ${index + 1}`} className="h-40 w-full object-cover" />
                    <div className="flex items-center justify-between gap-3 px-3 py-2 text-xs text-stone">
                      <span>Image {index + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="font-medium text-terracotta hover:text-umber"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-stone">{uploadingImages ? 'Uploading images to Cloudinary...' : `${images.length}/5 images added`}</p>
          </div>

          {error && <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream transition hover:bg-umber disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Saving...' : 'Create product'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/creator/products')}
              className="inline-flex items-center justify-center rounded-full border border-stone-200 bg-white px-5 py-3 text-sm font-medium text-ink transition hover:border-terracotta hover:text-terracotta"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
