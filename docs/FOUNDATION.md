# Week 1-2: Foundation — Database & Auth Setup

This phase sets up the core database schema, Row-Level Security policies, and Supabase authentication configuration.

## What's Included

### 1. Database Schema (`supabase/schema.sql`)
Complete PostgreSQL schema with 7 tables:
- **profiles** — User accounts (auth sync)
- **creator_profiles** — Creator shop details
- **products** — Product catalog
- **orders** — Order records
- **order_items** — Line items with commission calculation
- **reviews** — Product ratings & comments
- **payouts** — Creator earnings tracking

All tables have:
- ✅ Row-Level Security (RLS) enabled
- ✅ RLS policies (who can read/write what)
- ✅ Performance indexes
- ✅ UUID primary keys & foreign key constraints

### 2. Supabase Client (`src/lib/supabase.ts`)
Helper functions for:
- `getCurrentUser()` — Get logged-in user
- `signUpUser()` — User registration (buyer/creator)
- `loginUser()` / `logoutUser()` — Auth sessions
- `resetPassword()` — Password reset flow
- `isCreator()` — Check user role
- `createCreatorProfile()` — Onboarding
- `isUsernameAvailable()` — Unique username validation
- `onAuthStateChange()` — Listen for auth changes

### 3. TypeScript Types (`src/types/database.ts`)
Full type definitions for all tables:
- Database types matching schema exactly
- Helper type exports (Profile, Product, Order, etc.)
- Enum types for statuses and categories

### 4. Environment Setup (`.env.example`)
Updated with Supabase keys and other service configurations.

## Setup Steps

1. **Create Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Create new project
   - Copy URL & Anon Key to `.env.local`

2. **Run Schema**
   - In Supabase dashboard → SQL Editor
   - Copy contents of `supabase/schema.sql`
   - Execute the SQL script
   - Verify all tables created ✓

3. **Verify RLS Policies**
   - Go to Authentication → Policies
   - Confirm all 7 tables have policies enabled
   - Test policies in SQL Editor

4. **Install Dependencies** (if not already done)
   ```bash
   npm install @supabase/supabase-js
   ```

5. **Test Supabase Connection**
   - Add API keys to `.env.local`
   - Start dev server: `npm run dev`
   - Check browser console for errors

## Commission Logic (Preview)

Will be implemented in Week 4-5:
- Platform: 12% commission on all orders
- Creator: 88% of product price
- Stored per order_item for tracking

Example:
```
Product Price: Tk 800
Quantity: 1
Platform Fee: Tk 96 (12%)
Creator Payout: Tk 704 (88%)
```

## RLS Policy Summary

| Table | Role | Can Read | Can Write |
|-------|------|----------|-----------|
| profiles | User | Own only | Own only |
| creator_profiles | Public | All | Own only |
| products | Public | Active | Creator own |
| orders | Buyer | Own | Own |
| order_items | Buyer/Creator | Related | System |
| reviews | Public | All | Own only |
| payouts | Creator | Own | System |

## Next Steps

- Week 2-3: Auth UI (signup/login pages)
- Week 3: Role-based redirects & middleware
- Week 4-5: SSLCommerz payment integration
- Week 6-7: Admin panel & email notifications

## Files Created This Phase

✅ `supabase/schema.sql`  
✅ `src/lib/supabase.ts`  
✅ `src/types/database.ts`  
✅ `.env.example` (updated)

---
**Status:** Foundation Complete ✓  
**Next Milestone:** Authentication UI (Week 2-3)
