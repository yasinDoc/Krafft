import { z } from 'zod'
import { MAX_QTY_PER_ITEM } from '@/lib/pricing'

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, min <= 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((v) => v || null)
    .nullable()
    .optional()

/** Bangladeshi mobile: 01XXXXXXXXX, optionally prefixed with +88 / 88 (i.e. +880 1XXXXXXXXX). Normalised to 01XXXXXXXXX. */
export const bdPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .refine((v) => /^(\+?88)?01[3-9]\d{8}$/.test(v), 'Enter a valid Bangladeshi mobile number (01XXXXXXXXX).')
  .transform((v) => v.replace(/^\+?88/, ''))

export const email = z.string().trim().toLowerCase().email('Enter a valid email address.')
export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')

export const signupSchema = z.object({
  fullName: trimmed(2, 120, 'Name'),
  email,
  password,
})

export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required.') })

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters.')
  .max(30, 'Username must be at most 30 characters.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens only.')

export const RESERVED_USERNAMES = new Set([
  'admin', 'api', 'krafft', 'support', 'help', 'shop', 'creator', 'creators', 'login', 'signup',
  'checkout', 'cart', 'orders', 'account', 'settings', 'about', 'terms', 'privacy',
])

export function normalizeUsername(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
}

const cloudinaryUrl = z.string().regex(/^https:\/\/res\.cloudinary\.com\/[-A-Za-z0-9_./%]+$/, 'Invalid image URL.')

export const shopSchema = z.object({
  shopName: trimmed(2, 80, 'Shop name'),
  username: usernameSchema.refine((u) => !RESERVED_USERNAMES.has(u), 'That username is reserved.'),
  bio: optionalText(1000, 'Bio'),
  location: optionalText(120, 'Location'),
})

export const shopUpdateSchema = shopSchema.omit({ username: true }).extend({
  avatarUrl: cloudinaryUrl.nullable().optional(),
  bannerUrl: cloudinaryUrl.nullable().optional(),
})

export const payoutDetailsSchema = z
  .object({
    method: z.enum(['bkash', 'nagad', 'bank_transfer']),
    accountName: trimmed(2, 120, 'Account name'),
    accountNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ''))
      .refine((v) => /^\d{6,24}$/.test(v), 'Account number must be digits only.'),
    bankName: optionalText(120, 'Bank name'),
    branchName: optionalText(120, 'Branch name'),
  })
  .refine((v) => v.method !== 'bank_transfer' || Boolean(v.bankName), {
    message: 'Bank name is required for bank transfers.',
    path: ['bankName'],
  })

export const productSchema = z.object({
  title: trimmed(3, 140, 'Title'),
  description: optionalText(5000, 'Description'),
  price: z.coerce
    .number({ message: 'Enter a valid price.' })
    .min(10, 'Minimum price is ৳10.')
    .max(1_000_000, 'Price is too high.')
    .transform((v) => Math.round(v * 100) / 100),
  category: z.enum(['fashion', 'beauty', 'handcraft'], { message: 'Choose a category.' }),
  stock: z.coerce.number({ message: 'Enter stock.' }).int('Stock must be a whole number.').min(0).max(100_000),
  status: z.enum(['draft', 'active', 'paused']),
  images: z.array(cloudinaryUrl).max(8, 'Up to 8 photos.'),
  imageAlts: z.array(z.string().trim().max(200, 'Photo descriptions must be at most 200 characters.')).max(8).default([]),
})

export const cartLineSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
})

export const checkoutSchema = z.object({
  items: z.array(cartLineSchema).min(1, 'Your cart is empty.').max(30),
  name: trimmed(2, 120, 'Name'),
  phone: bdPhone,
  address: trimmed(8, 500, 'Address'),
  city: trimmed(2, 80, 'City'),
  area: z.enum(['inside_dhaka', 'outside_dhaka']),
  notes: optionalText(500, 'Notes'),
  paymentMethod: z.enum(['sslcommerz', 'cod']),
})

export const reviewSchema = z.object({
  productId: z.uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: optionalText(2000, 'Review'),
})

export const fulfillmentSchema = z.object({
  itemId: z.uuid(),
  status: z.enum(['shipped', 'delivered']),
  courier: optionalText(60, 'Courier'),
  tracking: optionalText(80, 'Tracking number'),
})

/** A courier merchant login. Secrets are trimmed but otherwise kept exactly as typed. */
export const courierAccountSchema = z.discriminatedUnion('courier', [
  z.object({
    courier: z.literal('steadfast'),
    apiKey: trimmed(8, 200, 'API key'),
    secretKey: trimmed(8, 200, 'Secret key'),
  }),
  z.object({
    courier: z.literal('pathao'),
    clientId: trimmed(3, 200, 'Client ID'),
    clientSecret: trimmed(8, 300, 'Client secret'),
    username: email,
    password: z.string().min(1, 'Password is required.').max(200, 'Password is too long.'),
    storeId: z.string().trim().regex(/^\d{1,20}$/, 'Store ID is a number from your Pathao panel.'),
  }),
])

const optionalPositiveInt = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.coerce.number().int().positive().optional(),
)

export const bookShipmentSchema = z.object({
  orderId: z.uuid(),
  courier: z.enum(['steadfast', 'pathao']),
  weightKg: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? 0.5 : v),
    z.coerce.number().min(0.1, 'Weight must be at least 0.1 kg.').max(10, 'Weight must be at most 10 kg.'),
  ),
  note: optionalText(200, 'Note'),
  cityId: optionalPositiveInt,
  zoneId: optionalPositiveInt,
})

export const accountSchema = z.object({
  fullName: trimmed(2, 120, 'Name'),
  phone: z.union([bdPhone, z.literal('').transform(() => null)]),
})

export const payoutSchema = z.object({
  creatorId: z.uuid(),
  kind: z.enum(['payout', 'collection']).default('payout'),
  amount: z.coerce.number().positive('Amount must be positive.').max(10_000_000),
  method: z.enum(['bkash', 'nagad', 'bank_transfer']),
  reference: optionalText(120, 'Reference'),
  note: optionalText(500, 'Note'),
})

export const creatorReviewSchema = z.object({
  creatorId: z.uuid(),
  status: z.enum(['approved', 'rejected', 'suspended', 'pending']),
  commissionRate: z.coerce.number().min(0).max(50).transform((v) => Math.round(v * 100) / 10000),
  note: optionalText(500, 'Note'),
})

/** First error message per field, for forms. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form'
    out[key] ??= issue.message
  }
  return out
}
