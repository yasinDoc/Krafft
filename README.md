# 🎨 Krafft - Marketplace for Handcraft Creators

A curated two-sided marketplace connecting indie fashion, beauty & handcraft creators in Bangladesh with buyers worldwide. Built with Next.js 14, Supabase, Tailwind CSS, and SSLCommerz payment integration.

**Status:** Pre-Launch | **Stack:** Next.js 14 • Supabase (PostgreSQL) • Tailwind CSS • SSLCommerz • Cloudinary • Resend • TypeScript

---

## 📋 Team Structure & Git Branches

### 4 Developers, 4 Feature Branches, 1 Main Branch

| Developer | Branch | Responsibilities |
|-----------|--------|-----------------|
| **Yasin** (Owner) | `main` + `feat/auth-payments` | Auth system, payments, supabase schema, RLS policies, commission logic, merge authority |
| **Inan** | `feat/creator-dashboard` | Creator onboarding, dashboard, product CRUD, image upload, earnings view |
| **Jarif** | `feat/buyer-storefront` | Homepage, product grid, filters, product detail pages (SSR/SEO), cart, checkout form |
| **Arman** | `feat/ui-components` | Design system, reusable components (Button, Input, Badge), layouts, responsive design |

---

## 🔧 Initial Setup (Yasin Only - Do This Once)

### Step 1: Create GitHub Repository
```bash
# Go to github.com → New repository → name: krafft → Private → Create
```

### Step 2: Push Initial Scaffold
```bash
git add .
git commit -m "initial: project scaffold"
git remote add origin https://github.com/YOUR_USERNAME/krafft.git
git branch -M main
git push -u origin main
```

### Step 3: Protect Main Branch
**GitHub → Repo → Settings → Branches → Add rule**
- Branch name pattern: `main`
- ✓ Require a pull request before merging
- ✓ Require approvals: 1 (Yasin reviews before merge)
- Save changes

### Step 4: Add Collaborators
**GitHub → Repo → Settings → Collaborators → Add people**
- Inan → Role: Write
- Jarif → Role: Write
- Arman → Role: Write
- They'll receive email invites (must accept)

### Step 5: Create Feature Branches
Each teammate runs (replace THEIR_BRANCH and USERNAME):
```bash
git clone https://github.com/YOUR_USERNAME/krafft.git
cd krafft
npm install

# Inan runs:
git checkout -b feat/creator-dashboard

# Jarif runs:
git checkout -b feat/buyer-storefront

# Arman runs:
git checkout -b feat/ui-components
```

---

## 📅 Daily Git Workflow - Every Developer Does This

### 1. Start of Day - Sync with Main
```bash
git checkout main
git pull origin main
git checkout feat/YOUR-BRANCH
git merge main              # Keeps your branch up to date
```

### 2. Make Changes
```bash
# Work, work, work...
```

### 3. Commit Frequently (Small, Meaningful Commits)
```bash
git add .
git commit -m "feat: add product upload form with cloudinary"
# or
git commit -m "fix: resolve commission calculation logic"
# or
git commit -m "style: update button hover states"
```

**✅ Good commits:** One feature per commit, descriptive messages  
**❌ Bad commits:** "changes", "fixed stuff", "aaa"

### 4. Push to GitHub
```bash
git push origin feat/YOUR-BRANCH
```

### 5. Create Pull Request (When Feature is Ready)
**GitHub → Pull Requests → New PR**
- Base: `main` ← Compare: `feat/YOUR-BRANCH`
- Title: "feat: add creator dashboard analytics"
- Description: What you built
- Assign **Yasin** as reviewer
- Create PR

### 6. Yasin Reviews & Merges
- Reviews code, leaves comments if needed
- Approves ✓ "Looks good!"
- Clicks "Confirm merge"
- GitHub offers to delete the branch → Accept

### 7. After Merge - Everyone Syncs
```bash
git checkout main
git pull origin main
# You now have the new features locally
```

---

## 🚨 Critical Team Rules (AGREE BEFORE YOU CODE)

### Rule 01: Never Push Directly to Main
- **Only** work on your feature branch
- **Only** Yasin merges PRs into main
- Pushing directly breaks everyone's work

### Rule 02: Pull Main Every Morning
```bash
git checkout main
git pull origin main
```
- Prevents merge conflicts piling up
- Keeps your branch fresh

### Rule 03: NEVER Commit `.env.local`
- Contains API keys → security breach
- `.gitignore` already blocks this
- Share keys privately via WhatsApp (Yasin distributes)

### Rule 04: Commit Small and Often
- One commit = one feature/fix
- Easy to review, easy to undo if broken
- NOT one commit per 3 days of work

### Rule 05: Don't Edit Outside Your Area
- **Inan:** Stay in creator dashboard files only
- **Jarif:** Stay in buyer storefront files only
- **Arman:** Owns components/ui/ — others import, don't rebuild
- **Arman:** Build Button, Input, Badge FIRST (Week 1) before others start

### Rule 06: Use Arman's UI Components
```tsx
// ✓ Good: Import from Arman's components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/Input'

// ❌ Bad: Build your own Button
const MyButton = () => <button>...</button>
```
This keeps the design consistent.

### Rule 07: PR Before Weekend
- Don't sit on finished work
- Open PR so Yasin can merge
- Stale branches = hard to merge

### Rule 08: Merge Conflicts? Message Yasin on WhatsApp
- Don't panic, don't delete code randomly
- Yasin will help resolve safely

---

## 📝 Commit Message Format

```
<type>: <subject>

<optional body>
```

**Types:**
- `feat:` new feature
- `fix:` bug fix
- `style:` UI/CSS only (no logic)
- `chore:` dependencies, config
- `docs:` documentation
- `refactor:` code reorganization

**Examples:**
```
feat: add product listing form with cloudinary upload
fix: correct commission calculation (12% not 10%)
style: update button hover states to teal
chore: update next.js to 14.2
docs: add setup instructions to README
```

---

## 🗂️ Project Structure

```
krafft/
├── src/
│   ├── app/                          ← All pages (Next.js App Router)
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx        ← Yasin
│   │   │   └── signup/page.tsx       ← Yasin
│   │   ├── (buyer)/
│   │   │   ├── page.tsx              ← Jarif (homepage)
│   │   │   ├── products/[id]/        ← Jarif (product detail + SSR)
│   │   │   ├── checkout/             ← Jarif
│   │   │   └── orders/               ← Jarif (order history)
│   │   ├── (creator)/
│   │   │   ├── dashboard/            ← Inan (creator home)
│   │   │   ├── products/             ← Inan (product CRUD)
│   │   │   ├── orders/               ← Inan (creator sees orders)
│   │   │   ├── earnings/             ← Inan (payout summary)
│   │   │   └── onboarding/           ← Inan (setup wizard)
│   │   ├── (admin)/                  ← Yasin only
│   │   │   ├── creators/
│   │   │   └── orders/
│   │   ├── shop/[username]/          ← Jarif (creator's public shop)
│   │   └── api/
│   │       ├── payments/             ← Yasin (SSLCommerz hooks)
│   │       └── webhooks/
│   │
│   ├── components/
│   │   ├── ui/                       ← Arman's Design System
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── LoadingSkeletons.tsx
│   │   ├── layout/                   ← Arman
│   │   │   ├── Navbar.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── CreatorSidebar.tsx
│   │   ├── products/                 ← Shared
│   │   │   └── ProductCard.tsx
│   │   └── checkout/                 ← Jarif
│   │       ├── CartSummary.tsx
│   │       └── PaymentForm.tsx
│   │
│   ├── lib/                          ← Helper functions
│   │   ├── supabase.ts               ← DB client (Yasin setup)
│   │   ├── cloudinary.ts             ← Image upload (Inan + Jarif)
│   │   ├── sslcommerz.ts             ← Payments (Yasin)
│   │   ├── resend.ts                 ← Emails (Yasin)
│   │   ├── commission.ts             ← Math (Yasin)
│   │   └── auth.ts                   ← Auth helpers (Yasin)
│   │
│   ├── types/
│   │   ├── database.ts               ← TypeScript types for Supabase
│   │   └── api.ts
│   │
│   ├── supabase/
│   │   ├── schema.sql                ← All tables (Yasin)
│   │   └── migrations/
│   │
│   └── styles/
│       └── globals.css
│
├── public/
├── .env.local                        ← NEVER commit (in .gitignore)
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
└── README.md
```

**File Ownership:**
- **Yasin:** `src/app/(auth)`, `src/app/(admin)`, `src/lib/supabase.ts`, `src/lib/sslcommerz.ts`, `src/lib/commission.ts`, `src/api/payments`
- **Inan:** `src/app/(creator)`, all creator features
- **Jarif:** `src/app/(buyer)`, all buyer features, `src/app/shop/[username]`
- **Arman:** `src/components/ui/**`, `src/components/layout/**`

---

## 🎯 10-Week Build Timeline

**Week 1-2: Foundation (Parallel Work)**
- Yasin: Auth, database schema, RLS policies, supabase setup
- Inan: Creator onboarding form
- Jarif: Nothing yet (wait for UI)
- **Arman:** Design system — Button, Input, Badge (CRITICAL PATH)

**Week 3-4: Creator Tools**
- Inan: Product CRUD, Cloudinary upload, creator dashboard
- Jarif: Homepage, product grid (use Arman's ProductCard)
- Arman: Navbar, Footer, product card component

**Week 5-6: Buyer Experience**
- Jarif: Product detail pages (SSR), cart, checkout
- Inan: Creator order view
- Arman: Mobile responsive, loading skeletons

**Week 7-8: Payments**
- Yasin: SSLCommerz integration, success/fail webhooks
- Inan: Order tracking
- Jarif: Checkout form refinement

**Week 9: Polish + Orders**
- Yasin: Commission calc, payout table
- Inan: Earnings view
- Jarif: Order history
- Arman: Reviews component (after Yasin builds infrastructure)

**Week 10: Launch**
- Yasin: Go live checklist, main branch last merge
- Test real Tk 10 payment
- Deploy to Vercel
- Live!

---

## 💻 Tech Stack Details

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Frontend** | Next.js 14 (App Router) | SSR for SEO on product pages |
| **Styling** | Tailwind CSS | Mobile-first, utility classes |
| **Database** | Supabase (PostgreSQL) | Row-level security, real-time |
| **Auth** | Supabase Auth + Middleware | Role-based redirects (buyer vs creator) |
| **Images** | Cloudinary | Auto-resize, optimize, CDN |
| **Payments** | SSLCommerz | Bangladesh's trusted payment gateway |
| **Email** | Resend (React Email) | Transactional emails (order confirm) |
| **Hosting** | Vercel | Auto-deploys from main branch |
| **Language** | TypeScript | Type safety, better DX |

---

## 🔐 Security Checklist

- [ ] Never commit `.env.local` (keys exposed = company breached)
- [ ] Enable Row-Level Security on all Supabase tables
- [ ] Creator can only edit their own products
- [ ] Buyer can only see their own orders
- [ ] Admin panel behind role check
- [ ] Payment webhook validates SSLCommerz signature
- [ ] Sensitive data not exposed in API responses

---

## 📞 Quick Reference - Common Git Commands

```bash
# See current branch
git branch

# Create and switch to new branch
git checkout -b feat/new-feature

# Switch to existing branch
git checkout main

# See changes you made
git status
git diff

# Stage and commit
git add .
git commit -m "feat: description"

# Push to GitHub
git push origin feat/your-branch

# Pull latest from main
git pull origin main

# Merge main into your branch
git checkout feat/your-branch
git merge main

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes)
git reset --hard HEAD~1

# See commit history
git log --oneline
```

---

## 🆘 Troubleshooting

**Merge Conflicts?**
```bash
git status  # See conflicted files
# Open files, resolve conflicts (Git shows <<<< and >>>>)
git add .
git commit -m "resolve: merge conflict in ProductCard"
```

**Accidentally Committed to Wrong Branch?**
```bash
git reset --soft HEAD~1
git checkout -b feat/correct-branch
git commit -m "feat: description"
```

**Main Branch Updated? Sync Your Branch**
```bash
git checkout feat/your-branch
git merge main
# Fix any conflicts if they exist
git push origin feat/your-branch
```

**Lost Changes?**
```bash
git reflog  # See your commits
git reset --hard <commit-hash>  # Go back to that commit
```

---

## 📊 Database Schema (7 Tables)

**profiles** — Extends Supabase auth.users
- id, role, full_name, avatar_url, phone, created_at

**creator_profiles** — Extra data for creators only
- id, shop_name, username (unique), bio, banner_url, location, bkash_number, bank_account, is_verified, is_featured, total_sales

**products** — Listings
- id, creator_id, title, description, price, category, images[], stock, status, tags[], views, created_at

**orders** — Buyer purchases
- id, buyer_id, status, total_amount, shipping_address (JSON), payment_method, sslcommerz_tran_id, created_at

**order_items** — Line items per order
- id, order_id, product_id, creator_id, quantity, unit_price, commission_rate, commission_amount, creator_payout, created_at

**reviews** — Buyer ratings
- id, product_id, buyer_id, order_item_id, rating (1-5), comment, created_at

**payouts** — Weekly creator earnings
- id, creator_id, amount, method (bkash|bank), status (pending|paid), period_start, period_end, paid_at

---

## 🚀 Deployment

**Main branch → Vercel**
- Vercel auto-deploys when Yasin merges to main
- Environment variables set in Vercel dashboard
- Preview URLs for each PR (Yasin can test before merge)
- Custom domain: `krafft.com.bd`

---

## 📚 Resources

- **Next.js Docs:** https://nextjs.org/docs
- **Supabase Docs:** https://supabase.com/docs
- **Tailwind:** https://tailwindcss.com
- **SSLCommerz API:** https://developer.sslcommerz.com
- **Git Tutorial:** https://github.com/git-tips/tips

---

## 📝 License & Credits

Built with ❤️ for creators in Bangladesh.

**Contributors:**
- Yasin — Lead, Auth & Payments, Design System & UI
- Inan — Creator Experience
- Jarif — Buyer Experience
- Arman — Design System & UI(Assistant)

---

**Last Updated:** May 2026  
**Version:** 1.0 (Pre-Launch)
