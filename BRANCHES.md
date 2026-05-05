# 🌿 Branch Breakdown & Developer Roadmap

## Main Branch
**Branch:** `main`  
**Owner:** Yasin  
**Status:** Protected (requires PR + 1 approval)  
**Policy:** Only Yasin merges PRs. No direct pushes.

---

## Feature Branch: `feat/auth-payments`

**Owner:** Yasin (Lead Developer)

### Responsibilities
- User authentication (signup, login, logout, password reset)
- Role-based access control (buyer vs creator redirect)
- Payment system integration (SSLCommerz)
- Commission calculation logic
- Creator payout system
- Database schema & Row-Level Security policies

### Tasks & Deliverables

#### Week 1-2: Foundation
- [ ] Supabase project setup & PostgreSQL schema
- [ ] Create 7 tables: profiles, creator_profiles, products, orders, order_items, reviews, payouts
- [ ] Enable Row-Level Security on all tables
- [ ] Create RLS policies (who can read/write what)
- [ ] Supabase auth config (email/password, email verification)

**Files Created:**
- `supabase/schema.sql` — All table definitions
- `src/lib/supabase.ts` — Supabase client & helpers
- `src/types/database.ts` — TypeScript types

**Deliverable:** ✓ Database ready, auth working, Supabase dashboard accessible

---

#### Week 2-3: Authentication
- [ ] Create `src/app/(auth)/signup/page.tsx` — Creator & Buyer signup forms
- [ ] Create `src/app/(auth)/login/page.tsx` — Login form
- [ ] Middleware route protection (redirect to login if not authenticated)
- [ ] Role-based redirects (creator → /dashboard, buyer → /)
- [ ] Profile creation on signup (trigger in Supabase)

**Files Created:**
- `src/app/(auth)/layout.tsx` — Auth layout
- `src/middleware.ts` — Route protection
- `src/app/(auth)/signup/page.tsx`
- `src/app/(auth)/login/page.tsx`
- `src/lib/auth.ts` — Auth utilities

**Deliverable:** ✓ Signup/login works, role-based redirects working

---

#### Week 4-5: Payments & Commission
- [ ] SSLCommerz API integration setup
- [ ] Create `src/api/payments/initiate/route.ts` — Payment endpoint
- [ ] Create `src/api/payments/success/route.ts` — Success webhook (saves order)
- [ ] Create `src/api/payments/fail/route.ts` — Failure webhook
- [ ] Commission calculation: 12% platform fee, 88% to creator
- [ ] Store commission_amount & creator_payout on order_items

**Files Created:**
- `src/lib/sslcommerz.ts` — SSLCommerz client
- `src/lib/commission.ts` — Commission math
- `src/api/payments/initiate/route.ts`
- `src/api/payments/success/route.ts`
- `src/api/payments/fail/route.ts`

**Example Commission Logic:**
```
Product price: Tk 800
Quantity: 1
Subtotal: Tk 800

Commission (12%): Tk 96
Creator Payout (88%): Tk 704

Platform keeps: Tk 96 (payment processing ~1.5% leaves ~10.5% margin)
```

**Deliverable:** ✓ Payment flow works in sandbox mode

---

#### Week 6-7: Polish & Admin Panel
- [ ] Create `src/app/(admin)` pages (verify creators, view all orders)
- [ ] Payout calculation & tracking
- [ ] Email notifications (Resend integration)

**Files Created:**
- `src/app/(admin)/creators/page.tsx`
- `src/app/(admin)/orders/page.tsx`
- `src/lib/resend.ts`

**Deliverable:** ✓ Full payment cycle working (test with real Tk 10)

---

### Code Examples

**Creating Commission Record:**
```typescript
// src/lib/commission.ts
const COMMISSION_RATE = 0.12; // 12%

export function calculateCommission(price: number, qty: number) {
  const subtotal = price * qty;
  const commission = Math.round(subtotal * COMMISSION_RATE * 100) / 100;
  const creatorPayout = subtotal - commission;
  
  return { subtotal, commission, creatorPayout };
}
```

**SSLCommerz Payment Initiate:**
```typescript
// src/api/payments/initiate/route.ts
import { sslcommerz } from '@/lib/sslcommerz'

export async function POST(req: Request) {
  const { orderId, items, buyer, amount } = await req.json()
  
  const paymentData = {
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASS,
    total_amount: amount,
    currency: 'BDT',
    tran_id: orderId, // Unique order ID
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/success`,
    fail_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/fail`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/checkout`,
    // ... customer details
  }
  
  const gatewayPageURL = await sslcommerz.init(paymentData)
  return Response.json({ url: gatewayPageURL })
}
```

---

### Dependencies & Keys Needed
- Supabase URL & Anon Key
- SSLCommerz Store ID & Password
- Resend API Key
- Environment variables in `.env.local`

---

### Definition of Done ✓
- [ ] All auth endpoints working
- [ ] Supabase RLS policies enforced
- [ ] Test payment flow (Tk 10 with SSLCommerz sandbox)
- [ ] Commission logic tested & documented
- [ ] All changes PR'd and merged to main
- [ ] Code reviewed by self-check

---

---

## Feature Branch: `feat/creator-dashboard`

**Owner:** Inan (Creator Experience)

### Responsibilities
- Creator onboarding form
- Creator dashboard (overview, stats)
- Product CRUD (Create, Read, Update, Delete)
- Image upload via Cloudinary
- Order tracking & earnings summary
- Creator profile/shop setup

### Tasks & Deliverables

#### Week 2-3: Creator Onboarding
- [ ] Create `src/app/(creator)/onboarding/page.tsx` — Signup form for creators
- [ ] Form fields: shop_name, username (unique), bio, location, bKash number, bank account
- [ ] Username slug validation (only alphanumeric + dash)
- [ ] After submit: redirect to dashboard

**Files Created:**
- `src/app/(creator)/onboarding/page.tsx`
- `src/lib/creator.ts` — Creator utilities

**Deliverable:** ✓ Creator signup complete, profile created in DB

---

#### Week 3-4: Product Listing (CRUD)
- [ ] Create `src/app/(creator)/products/page.tsx` — Product list view
- [ ] Create `src/app/(creator)/products/new/page.tsx` — Add product form
- [ ] Create `src/app/(creator)/products/[id]/edit/page.tsx` — Edit product
- [ ] Product fields: title, description, price, category (fashion/beauty/handcraft), images, stock, status (draft/active/paused/sold_out)
- [ ] Delete product (soft delete or status = 'deleted')

**Files Created:**
- `src/app/(creator)/products/page.tsx`
- `src/app/(creator)/products/new/page.tsx`
- `src/app/(creator)/products/[id]/edit/page.tsx`
- `src/components/products/ProductForm.tsx` — Reusable form

**Deliverable:** ✓ Can create/edit/delete products

---

#### Week 3-4: Image Upload (Cloudinary)
- [ ] Setup Cloudinary account
- [ ] Create upload widget in product form
- [ ] Upload up to 5 images per product
- [ ] Display image previews
- [ ] Store Cloudinary URLs in images[] array

**Files Created:**
- `src/lib/cloudinary.ts` — Cloudinary client

**Deliverable:** ✓ Product images uploading & storing

---

#### Week 4-5: Creator Dashboard
- [ ] Create `src/app/(creator)/dashboard/page.tsx` — Homepage for creators
- [ ] Show stats: total products, total earnings, orders this month, views
- [ ] Quick links: Upload product, View orders, Check earnings

**Files Created:**
- `src/app/(creator)/dashboard/page.tsx`

**Deliverable:** ✓ Dashboard showing stats

---

#### Week 5-6: Orders View
- [ ] Create `src/app/(creator)/orders/page.tsx` — See all orders for your products
- [ ] Show order items (what sold, quantity, price)
- [ ] Mark as "shipped" with tracking number
- [ ] Filter by status (pending, shipped, delivered)

**Files Created:**
- `src/app/(creator)/orders/page.tsx`

**Deliverable:** ✓ Creator sees orders for their products

---

#### Week 6-7: Earnings Summary
- [ ] Create `src/app/(creator)/earnings/page.tsx` — Payout tracking
- [ ] Show this week's earnings, this month's earnings
- [ ] Breakdown by product
- [ ] View payout history (when paid, via what method)

**Files Created:**
- `src/app/(creator)/earnings/page.tsx`

**Deliverable:** ✓ Earnings dashboard complete

---

### Code Examples

**Product Form (CRUD):**
```typescript
// src/app/(creator)/products/new/page.tsx
'use client'
import { useState } from 'react'
import { cloudinary } from '@/lib/cloudinary'
import { supabase } from '@/lib/supabase'

export default function NewProduct() {
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [images, setImages] = useState([])
  
  async function handleUpload(e) {
    const files = e.target.files
    for (let file of files) {
      const url = await cloudinary.upload(file)
      setImages([...images, url])
    }
  }
  
  async function handleSubmit() {
    const { data, error } = await supabase
      .from('products')
      .insert({
        creator_id: user.id,
        title,
        price: parseFloat(price),
        images,
        status: 'draft'
      })
    if (!error) alert('Product created!')
  }
  
  return (
    <form onSubmit={handleSubmit}>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Product name" />
      <input value={price} onChange={e => setPrice(e.target.value)} placeholder="Price (Tk)" type="number" />
      <input type="file" multiple onChange={handleUpload} />
      {images.map(img => <img src={img} key={img} />)}
      <button type="submit">Create Product</button>
    </form>
  )
}
```

---

### Dependencies & Keys
- Cloudinary API Key & Cloud Name
- Supabase anon key (provided by Yasin)
- Creator profile must exist (calls Yasin's auth first)

---

### Definition of Done ✓
- [ ] Creator can signup and create shop
- [ ] Can upload products with up to 5 images
- [ ] Can edit/delete own products
- [ ] Dashboard showing stats
- [ ] Can view orders for their products
- [ ] All changes PR'd and merged

---

---

## Feature Branch: `feat/buyer-storefront`

**Owner:** Jarif (Buyer Experience)

### Responsibilities
- Public homepage with product browsing
- Category filtering & search
- Individual product detail pages (SSR for SEO)
- Creator shop page (`/shop/[username]`)
- Shopping cart (React Context + localStorage)
- Checkout form & shipping address
- Order history

### Tasks & Deliverables

#### Week 3-4: Homepage & Product Grid
- [ ] Create `src/app/(buyer)/page.tsx` — Homepage
- [ ] Display all products in grid (responsive, 3 cols on desktop, 1 on mobile)
- [ ] Category filter tabs (Fashion, Beauty, Handcraft)
- [ ] Search bar (basic keyword search)
- [ ] Use ProductCard component from Arman

**Files Created:**
- `src/app/(buyer)/page.tsx`
- `src/components/products/ProductGrid.tsx`

**Deliverable:** ✓ Homepage showing all products with filters

---

#### Week 4-5: Product Detail Page (SSR + SEO)
- [ ] Create `src/app/(buyer)/products/[id]/page.tsx` — Single product page
- [ ] Display: full image carousel, title, description, price, category, creator name, reviews
- [ ] Server-side rendering for SEO (title tags, meta descriptions)
- [ ] "Add to Cart" button
- [ ] "View Creator's Shop" link
- [ ] Show reviews (if any) with 5-star ratings

**Files Created:**
- `src/app/(buyer)/products/[id]/page.tsx` — SSR component
- `src/app/(buyer)/products/[id]/layout.tsx` — Meta tags

**Deliverable:** ✓ SEO-optimized product pages

---

#### Week 5: Creator Shop Page
- [ ] Create `src/app/shop/[username]/page.tsx` — Creator's public storefront
- [ ] Show creator's bio, banner, products
- [ ] All their products in grid
- [ ] Link to each product detail

**Files Created:**
- `src/app/shop/[username]/page.tsx`

**Deliverable:** ✓ Creator storefront public

---

#### Week 5-6: Cart & Checkout
- [ ] Create React Context for cart (add/remove/update quantity)
- [ ] Cart data stored in localStorage
- [ ] Create `src/app/(buyer)/checkout/page.tsx` — Checkout form
- [ ] Form fields: name, email, phone, shipping address, city
- [ ] Order summary (product list, total, commission breakdown)
- [ ] "Pay Now" button → triggers Yasin's payment API

**Files Created:**
- `src/context/CartContext.tsx`
- `src/app/(buyer)/checkout/page.tsx`
- `src/components/checkout/CartSummary.tsx`
- `src/components/checkout/PaymentForm.tsx`

**Example Cart Context:**
```typescript
// src/context/CartContext.tsx
import { createContext, useState, useEffect } from 'react'

export const CartContext = createContext()

export function CartProvider({ children }) {
  const [items, setItems] = useState([])
  
  useEffect(() => {
    const saved = localStorage.getItem('cart')
    if (saved) setItems(JSON.parse(saved))
  }, [])
  
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items))
  }, [items])
  
  const addItem = (product) => {
    const existing = items.find(i => i.id === product.id)
    if (existing) {
      setItems(items.map(i => i.id === product.id ? {...i, qty: i.qty + 1} : i))
    } else {
      setItems([...items, { ...product, qty: 1 }])
    }
  }
  
  const removeItem = (id) => setItems(items.filter(i => i.id !== id))
  
  const total = items.reduce((sum, item) => sum + (item.price * item.qty), 0)
  
  return (
    <CartContext.Provider value={{ items, addItem, removeItem, total }}>
      {children}
    </CartContext.Provider>
  )
}
```

**Deliverable:** ✓ Cart works, checkout form collects shipping info

---

#### Week 6-7: Order History
- [ ] Create `src/app/(buyer)/orders/page.tsx` — View past orders
- [ ] Show order date, status (pending/paid/shipped/delivered), total, items
- [ ] Order detail page (click to see full details)
- [ ] Download invoice (or view in page)

**Files Created:**
- `src/app/(buyer)/orders/page.tsx`
- `src/app/(buyer)/orders/[id]/page.tsx`

**Deliverable:** ✓ Can view past orders

---

### Code Examples

**Product Detail SSR:**
```typescript
// src/app/(buyer)/products/[id]/page.tsx
import { supabase } from '@/lib/supabase'
import { Metadata } from 'next'

export async function generateMetadata({ params }): Promise<Metadata> {
  const { data: product } = await supabase
    .from('products')
    .select('title, description, images')
    .eq('id', params.id)
    .single()
  
  return {
    title: product.title,
    description: product.description,
    openGraph: {
      images: [product.images[0]]
    }
  }
}

export default async function ProductDetail({ params }) {
  const { data: product } = await supabase
    .from('products')
    .select('*')
    .eq('id', params.id)
    .single()
  
  return (
    <div>
      <img src={product.images[0]} alt={product.title} />
      <h1>{product.title}</h1>
      <p>Tk {product.price}</p>
      {/* Rest of component */}
    </div>
  )
}
```

---

### Dependencies & Keys
- Supabase anon key (provided by Yasin)
- Tailwind CSS (already setup)
- React Context for cart state

---

### Definition of Done ✓
- [ ] Homepage shows all products with filters
- [ ] Product pages SEO-optimized
- [ ] Creator shop pages working
- [ ] Cart adds/removes items
- [ ] Checkout form collects shipping
- [ ] Orders can be viewed
- [ ] All changes PR'd and merged

---

---

## Feature Branch: `feat/ui-components`

**Owner:** Arman (Design & UI System)

### Responsibilities
- Create reusable UI component library
- Design system (Button, Input, Badge, Modal, etc.)
- Navigation & Footer layouts
- Loading states & skeletons
- Mobile responsiveness across all components
- Consistent Tailwind styling

### Tasks & Deliverables

#### Week 1 (CRITICAL): Base Components
**This must be done FIRST because others depend on it!**

- [ ] Create `src/components/ui/Button.tsx` — Reusable button with variants (primary, secondary, outline)
- [ ] Create `src/components/ui/Input.tsx` — Text input with labels, placeholders, validation states
- [ ] Create `src/components/ui/Badge.tsx` — Small tags (category labels)
- [ ] Create `src/components/ui/Modal.tsx` — Dialog/modal overlay
- [ ] Document component usage in a Storybook or `/docs`

**Files Created:**
- `src/components/ui/Button.tsx`
- `src/components/ui/Input.tsx`
- `src/components/ui/Badge.tsx`
- `src/components/ui/Modal.tsx`

**Button Example:**
```typescript
// src/components/ui/Button.tsx
import { ReactNode } from 'react'

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  onClick?: () => void
  children: ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  onClick,
  children
}: ButtonProps) {
  const baseStyles = 'font-semibold rounded transition-colors'
  
  const variantStyles = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700',
    secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300',
    outline: 'border border-teal-600 text-teal-600 hover:bg-teal-50'
  }
  
  const sizeStyles = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  }
  
  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
```

**Deliverable:** ✓ Core components built & documented

---

#### Week 2: Layouts
- [ ] Create `src/components/layout/Navbar.tsx` — Top navigation
- [ ] Create `src/components/layout/Footer.tsx` — Footer
- [ ] Create `src/components/layout/CreatorSidebar.tsx` — Creator dashboard sidebar
- [ ] Mobile-responsive layouts (hamburger menu on mobile)
- [ ] Logo, navigation links, user menu

**Files Created:**
- `src/components/layout/Navbar.tsx`
- `src/components/layout/Footer.tsx`
- `src/components/layout/CreatorSidebar.tsx`

**Deliverable:** ✓ Layouts responsive on all devices

---

#### Week 3: Product Card & Loading States
- [ ] Create `src/components/products/ProductCard.tsx` — Reusable product listing card
- [ ] Show: image, title, price, creator name, star rating
- [ ] Create `src/components/ui/LoadingSkeletons.tsx` — Placeholder while loading
- [ ] Create error state component

**Files Created:**
- `src/components/products/ProductCard.tsx`
- `src/components/ui/LoadingSkeletons.tsx`

**Deliverable:** ✓ Cards used by Inan & Jarif for product grids

---

#### Week 4-5: Form Components & Responsive Refinements
- [ ] Create `src/components/ui/Select.tsx` — Dropdown select
- [ ] Create `src/components/ui/Textarea.tsx` — Large text input
- [ ] Create `src/components/ui/FileUpload.tsx` — File input with preview
- [ ] Test all components on actual mobile phone (iPhone + Android)
- [ ] Responsive utilities class documentation

**Files Created:**
- `src/components/ui/Select.tsx`
- `src/components/ui/Textarea.tsx`
- `src/components/ui/FileUpload.tsx`

**Deliverable:** ✓ All form components working & mobile-tested

---

#### Week 6-7: Reviews & Refinements
- [ ] Create `src/components/ui/StarRating.tsx` — 5-star display & input
- [ ] Create `src/components/reviews/ReviewCard.tsx` — Review display
- [ ] Polish animations & transitions
- [ ] Create design tokens file (colors, spacing, fonts)

**Files Created:**
- `src/components/ui/StarRating.tsx`
- `src/components/reviews/ReviewCard.tsx`
- `src/styles/tokens.css` — Design system variables

**Deliverable:** ✓ Full design system complete & documented

---

### Color Palette (Tailwind Config)
```javascript
// tailwind.config.ts
module.exports = {
  theme: {
    colors: {
      teal: {
        50: '#f0fdfa',
        100: '#ccfbf1',
        600: '#14b8a6',  // Primary
        700: '#0d9488',  // Dark
      },
      gray: {
        50: '#f9fafb',
        100: '#f3f4f6',
        200: '#e5e7eb',
        600: '#4b5563',
        800: '#1f2937',
      }
    }
  }
}
```

---

### Component Checklist
- [ ] Button (4 variants × 3 sizes)
- [ ] Input (text, email, number, password)
- [ ] Select (dropdown)
- [ ] Textarea (multi-line text)
- [ ] Badge (colored tags)
- [ ] Modal (overlay dialog)
- [ ] FileUpload (image picker)
- [ ] StarRating (1-5 stars)
- [ ] LoadingSkeleton (placeholder)
- [ ] Navbar (responsive)
- [ ] Footer (responsive)
- [ ] CreatorSidebar (dashboard menu)
- [ ] ProductCard (product listing)
- [ ] ReviewCard (review display)

---

### Definition of Done ✓
- [ ] All core components built
- [ ] Mobile responsive (test on actual phone)
- [ ] Storybook or usage documentation
- [ ] All components use Tailwind (no inline CSS)
- [ ] Other developers can import and use
- [ ] All changes PR'd and merged

---

---

## Sync Schedule

| Time | Activity |
|------|----------|
| **Daily Start (10 AM)** | Pull latest main: `git pull origin main` |
| **During Day** | Commit frequently with clear messages |
| **Late Afternoon** | Push your branch: `git push origin feat/your-branch` |
| **When Feature Done** | Create PR, assign Yasin |
| **Yasin Reviews** | Within 24 hours |
| **After Merge** | All sync with main again |

---

## Git Commands Cheat Sheet

```bash
# See your current branch
git branch

# Create & switch to new branch
git checkout -b feat/my-feature

# See what changed
git status
git diff

# Stage & commit
git add .
git commit -m "feat: description"

# Push to GitHub
git push origin feat/my-feature

# Update your branch from main
git merge main

# See commit history
git log --oneline --graph --all
```

---

## Emergency: I Messed Up!

| Problem | Solution |
|---------|----------|
| Committed to main by mistake | `git reset --soft HEAD~1` then `git checkout -b feat/new` then `git commit` |
| Committed something private | Tell Yasin IMMEDIATELY (may need force-push) |
| Merge conflict | Message Yasin, don't delete code randomly |
| Lost changes | `git reflog` to see history, `git reset --hard <commit>` to recover |
| Want to undo last commit | `git reset --soft HEAD~1` (keep changes) or `git reset --hard HEAD~1` (discard) |

---

**Last Updated:** May 2026  
**Maintained By:** Yasin (Lead)  
**Questions?** Ask in team chat or WhatsApp group!
