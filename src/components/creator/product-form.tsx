'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { Field, FormMessage, Input, Select, SubmitButton, Textarea } from '@/components/ui/form'
import { saveProduct } from '@/lib/actions/creator'
import { CATEGORIES } from '@/lib/site'
import type { Tables } from '@/types/database'
import { ImageUploader } from './image-uploader'

type Product = Pick<Tables<'products'>, 'id' | 'title' | 'description' | 'price' | 'category' | 'stock' | 'status' | 'images' | 'image_alts'>

export function ProductForm({
  product,
  commissionRate,
  shopApproved,
}: {
  product?: Product
  commissionRate: number
  shopApproved: boolean
}) {
  const [state, action] = useActionState(saveProduct, null)
  const [images, setImages] = useState<string[]>(product?.images ?? [])
  const [alts, setAlts] = useState<Record<string, string>>(() =>
    Object.fromEntries((product?.images ?? []).map((url, i) => [url, product?.image_alts?.[i] ?? ''])),
  )
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const fields = state && !state.ok ? state.fields : undefined
  const priceNum = Number(price)
  const earnings = Number.isFinite(priceNum) && priceNum > 0 ? priceNum - Math.round(priceNum * commissionRate * 100) / 100 : null
  const archived = product?.status === 'archived'

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
      {product && <input type="hidden" name="productId" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="imageAlts" value={JSON.stringify(images.map((url) => alts[url] ?? ''))} />

      <div className="space-y-6">
        <FormMessage state={state} />
        <section className="card space-y-5 p-6">
          <div className="space-y-1.5">
            <h2 id="photos-label" className="font-sans text-sm font-medium text-ink">
              Photos
            </h2>
            <div role="group" aria-labelledby="photos-label">
              <ImageUploader
                value={images}
                onChange={setImages}
                error={fields?.images}
                alts={alts}
                onAltChange={(url, text) => setAlts((a) => ({ ...a, [url]: text }))}
              />
            </div>
          </div>
        </section>

        <section className="card space-y-5 p-6">
          <Field label="Title" name="title" error={fields?.title} hint="What is it, and what makes it special? e.g. “Hand-stitched kantha cushion cover, indigo”">
            <Input name="title" defaultValue={product?.title} maxLength={140} required />
          </Field>
          <Field label="Description" name="description" optional error={fields?.description} hint="Materials, size, care, how it's made, and how long it takes to make if made-to-order.">
            <Textarea name="description" defaultValue={product?.description ?? ''} rows={7} maxLength={5000} />
          </Field>
          <Field label="Category" name="category" error={fields?.category}>
            <Select name="category" defaultValue={product?.category ?? ''} required>
              <option value="" disabled>
                Choose…
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card space-y-5 p-6">
          <Field
            label="Price (৳)"
            name="price"
            error={fields?.price}
            hint={earnings !== null ? `You earn ৳${earnings.toLocaleString('en-BD')} after ${Math.round(commissionRate * 100)}% commission.` : undefined}
          >
            <Input
              name="price"
              type="number"
              inputMode="decimal"
              min={10}
              step="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </Field>
          <Field label="Stock" name="stock" error={fields?.stock} hint="How many you can ship right now.">
            <Input name="stock" type="number" inputMode="numeric" min={0} step="1" defaultValue={product?.stock ?? 1} required />
          </Field>
          {archived ? (
            <p className="rounded-xl bg-paper px-4 py-3 text-sm text-muted">This product is archived and can&apos;t be relisted.</p>
          ) : (
            <Field
              label="Status"
              name="status"
              error={fields?.status}
              hint={!shopApproved ? 'Active listings go live once your shop is approved.' : undefined}
            >
              <Select name="status" defaultValue={product?.status === 'sold_out' ? 'active' : (product?.status ?? 'draft')}>
                <option value="draft">Draft — only you can see it</option>
                <option value="active">Active — visible to buyers</option>
                <option value="paused">Paused — hidden for now</option>
              </Select>
            </Field>
          )}
        </section>
        {!archived && (
          <div className="flex gap-2">
            <SubmitButton className="flex-1" pendingText="Saving…">
              {product ? 'Save changes' : 'Save product'}
            </SubmitButton>
            <Link
              href="/creator/products"
              className="inline-flex h-11 items-center rounded-full border border-line bg-white px-5 text-[15px] hover:bg-paper"
            >
              Cancel
            </Link>
          </div>
        )}
      </aside>
    </form>
  )
}
