'use client'

import type { ChangeEvent, FormEvent } from 'react'
import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { uploadImageToCloudinary } from '../../../../../lib/cloudinary'
import { productCategories, productStatuses, saveCreatorProduct } from '../../../../../lib/products'

const productFixtures: Record<string, {
  title: string
  description: string
  price: string
  category: 'fashion' | 'beauty' | 'handcraft'
  stock: string
  status: 'draft' | 'active' | 'paused' | 'sold_out'
  images: string[]
}> = {
  '1': {
    title: 'Handwoven tote bag',
    description: 'Durable cotton tote with a clean, minimal weave.',
    price: '1200',
    category: 'handcraft',
    stock: '18',
    status: 'active',
    images: ['https://images.example.com/tote-1.jpg'],
  },
  '2': {
    title: 'Clay tea cup set',
    description: 'A soft matte tea set for daily use and gifting.',
    price: '950',
    category: 'handcraft',
    stock: '6',
    status: 'draft',
    images: ['https://images.example.com/cups-1.jpg'],
  },
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const productId = Array.isArray(params.id) ? params.id[0] : params.id
  const fixture = productFixtures[productId] ?? productFixtures['1']

  const [title, setTitle] = useState(fixture.title)
  const [description, setDescription] = useState(fixture.description)
  const [price, setPrice] = useState(fixture.price)
  const [category, setCategory] = useState<(typeof productCategories)[number]>(fixture.category)
  const [stock, setStock] = useState(fixture.stock)
  const [status, setStatus] = useState<(typeof productStatuses)[number]>(fixture.status)
  const [images, setImages] = useState<string[]>(fixture.images)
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
      await saveCreatorProduct({ title, description, price, category, stock, status, images }, productId)
      router.push('/creator/products')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the product.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="space-y-2 border-b border-stone-200 pb-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Edit product</p>
          <h1 className="text-3xl font-display font-semibold text-ink">Update listing #{productId}</h1>
          <p className="max-w-2xl text-sm leading-6 text-stone">This route is ready for Supabase wiring and image upload work.</p>
        </div>

        <form className="mt-6 space-y-5" onSubmit={onSubmit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-medium text-ink">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                required
              />
            </label>

            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-medium text-ink">Description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-28 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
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
              {loading ? 'Saving...' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/creator/products')}
              className="inline-flex items-center justify-center rounded-full border border-stone-200 bg-white px-5 py-3 text-sm font-medium text-ink transition hover:border-terracotta hover:text-terracotta"
            >
              Back to products
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
