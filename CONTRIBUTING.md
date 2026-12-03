# Contributing Guidelines for Krafft Team

## ✅ Quality gate

CI blocks merges unless `npm run check` and `npm run build` pass. Run `npm run check` before pushing. Any change to the database goes in a **new** migration file plus a test in `tests/db/`.

## 🎯 Before You Start Coding

1. **Read the README** — Understand the project structure and your role
2. **Sync with main** — `git pull origin main`
3. **Check your branch** — You should be on `feat/your-branch`, NOT `main`
4. **Review the rules** — All 8 team rules are non-negotiable

---

## 🔀 Branch Naming Convention

- **Feature branches:** `feat/feature-name`
- **Bug fixes:** `fix/bug-description`
- **UI/CSS only:** `style/description`
- **Example:**
  - `feat/product-upload`
  - `fix/commission-calculation`
  - `style/button-hover-states`

---

## ✍️ Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
```
feat:      A new feature
fix:       A bug fix
docs:      Documentation only
style:     Changes that don't affect code meaning (formatting, tabs)
refactor:  Code change that neither fixes bug nor adds feature
perf:      Code change that improves performance
test:      Adding missing tests
chore:     Changes to build process, dependencies
```

### Scope (optional but helpful)
```
feat(auth): add login functionality
fix(payments): correct SSL Commerz webhook validation
style(ui): update button colors
```

### Subject Line Rules
- Use imperative, present tense: "add" not "added" or "adds"
- Don't capitalize first letter
- No period (.) at the end
- Limit to 50 characters
- Be specific

### Good Examples
```
feat(creator): add product upload with cloudinary
fix(checkout): resolve cart quantity not updating
style(navbar): update mobile responsive padding
chore: upgrade next.js to 14.2.0
refactor(auth): simplify middleware logic
```

### Bad Examples
```
fixed stuff
changes
aaa
updated
final version
```

---

## 📋 Before Creating a Pull Request

- [ ] Your code is tested locally
- [ ] All changes are on `feat/your-branch`
- [ ] You've committed with meaningful messages
- [ ] You've pulled latest main: `git merge main`
- [ ] No conflicts (or conflicts resolved)
- [ ] `npm run lint` passes (if applicable)
- [ ] You're not modifying files outside your area

---

## 🔄 Pull Request Process

### 1. Push Your Branch
```bash
git push origin feat/your-branch
```

### 2. Create PR on GitHub
- Title: `feat: add product listing form`
- Description template:
  ```
  ## What does this PR do?
  Adds a product listing form for creators with Cloudinary upload.
  
  ## Screenshots/Demo
  [Include screenshots or a demo link]
  
  ## Related Issues
  Closes #123
  
  ## Testing
  - [ ] Tested on mobile
  - [ ] Tested form validation
  - [ ] All fields working
  ```

### 3. Assign Yasin as Reviewer
- Right sidebar → Reviewers → Select Yasin

### 4. Wait for Review
- Yasin will review within 24 hours
- Don't force-push while under review (makes it hard to see changes)
- Respond to comments and make changes if needed
- Push additional commits (don't squash during review)

### 5. After Approval
- Yasin will click "Squash and merge" to keep history clean
- Branch auto-deletes
- You're done! 🎉

---

## ⚠️ Critical Don'ts

❌ **DON'T:**
- Push to `main` directly
- Commit `.env.local` files
- Edit files outside your assigned area
- Force-push (`--force`) without asking Yasin
- Merge PRs yourself (only Yasin does this)
- Build UI components if Arman already did

✅ **DO:**
- Pull `main` every morning
- Commit small and often
- Write clear commit messages
- Open PR when feature is done
- Test before pushing
- Ask Yasin if unsure about anything

---

## 🚨 Merge Conflict Resolution

When you see: `CONFLICT (content merge):`

### Step 1: Identify the problem
```bash
git status
# You'll see both branches' changes marked with <<<< and >>>>
```

### Step 2: Open the file
```
<<<<<<< HEAD (your branch)
your changes
=======
main branch changes
>>>>>>> main
```

### Step 3: Choose what to keep
- Delete the markers
- Keep the correct code
- Or combine both

### Step 4: Commit the fix
```bash
git add .
git commit -m "resolve: merge conflict in ProductCard"
git push origin feat/your-branch
```

**If you're unsure:** Message Yasin on WhatsApp before committing!

---

## 📊 File Ownership & Boundaries

| Person | Area | Can Edit | Cannot Edit |
|--------|------|----------|------------|
| **Yasin** | `src/app/(auth)`, `src/app/(admin)`, `src/lib/supabase.ts`, `src/lib/sslcommerz.ts`, `src/lib/commission.ts`, `src/api/payments` | Everything in their area | Other's branches (except merging) |
| **Inan** | `src/app/(creator)` | Creator pages, forms, dashboard | Buyer pages, components/ui |
| **Jarif** | `src/app/(buyer)`, `src/app/shop/[username]` | Buyer pages, checkout, product detail | Creator pages, components/ui |
| **Arman** | `src/components/ui`, `src/components/layout` | All design system components | Feature logic, pages |

---

## 🔧 Setting Up Your Local Environment

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/krafft.git
cd krafft

# Install dependencies
npm install

# Create .env.local (Yasin provides keys via WhatsApp)
cp .env.example .env.local
# Edit .env.local with your keys

# Create your feature branch
git checkout -b feat/YOUR-FEATURE

# Start development
npm run dev
```

---

## ✅ Checklist Before Pushing

```bash
# 1. Stage your changes
git add .

# 2. Verify what you're committing
git status
git diff --cached

# 3. Commit with a good message
git commit -m "feat: your feature description"

# 4. Make sure you're on the right branch
git branch  # Should show * feat/your-branch

# 5. Push
git push origin feat/your-branch

# 6. Create PR on GitHub
```

---

## 📞 Need Help?

1. **Merge conflict?** → Message Yasin
2. **Git broke?** → Ask in team chat
3. **Not sure about design?** → Ask Arman
4. **Question about API?** → Ask Yasin
5. **Stuck on a feature?** → Check README, then ask

**Remember:** It's better to ask questions than to break something! 🙌

---

## 🎓 Learn More

- **Git Basics:** https://git-scm.com/book/en/v2
- **GitHub Flow:** https://guides.github.com/introduction/flow/
- **Conventional Commits:** https://www.conventionalcommits.org/
