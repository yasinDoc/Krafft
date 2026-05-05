# Git Setup Instructions for Krafft Team

## 🚀 Quick Start for Each Teammate

### Prerequisites
- [ ] Git installed (`git --version` to check)
- [ ] GitHub account created
- [ ] Received collaborator invite email & accepted it

---

## Step 1: Clone the Repository (All Teammates)

```bash
git clone https://github.com/YOUR_USERNAME/krafft.git
cd krafft
npm install
```

Replace `YOUR_USERNAME` with the actual GitHub username/organization.

---

## Step 2: Create Your Feature Branch

### For Inan (Creator Dashboard)
```bash
git checkout -b feat/creator-dashboard
git push -u origin feat/creator-dashboard
```

### For Jarif (Buyer Storefront)
```bash
git checkout -b feat/buyer-storefront
git push -u origin feat/buyer-storefront
```

### For Arman (UI Components)
```bash
git checkout -b feat/ui-components
git push -u origin feat/ui-components
```

---

## Step 3: Daily Workflow

### Morning (Before Starting Work)
```bash
# Switch to main
git checkout main

# Get latest updates
git pull origin main

# Switch back to your branch
git checkout feat/YOUR-BRANCH

# Merge the latest main into your branch
git merge main
```

### During the Day (Save Your Work)
```bash
# Check what you changed
git status

# Stage changes
git add .

# Commit with meaningful message
git commit -m "feat: add login form validation"

# Push to GitHub
git push origin feat/YOUR-BRANCH
```

### When Feature is Ready (Create PR)
1. Go to https://github.com/YOUR_USERNAME/krafft
2. Click "Pull Requests" → "New Pull Request"
3. Base: `main` ← Compare: `feat/YOUR-BRANCH`
4. Fill in title and description
5. Assign **Yasin** as reviewer
6. Click "Create Pull Request"

---

## Step 4: After PR is Merged

```bash
# Switch to main
git checkout main

# Pull the merged changes
git pull origin main

# Continue working
# (Your old branch still exists; you can use it if feature isn't complete)
```

---

## ⚙️ Git Configuration (Run Once)

Set your name and email:
```bash
git config --global user.name "Your Full Name"
git config --global user.email "your.email@example.com"
```

Check it worked:
```bash
git config --list | grep user
```

---

## 📖 Understanding Git Terms

| Term | Meaning |
|------|---------|
| **Repository** | Project folder with version history |
| **Branch** | Separate copy of code to work on without affecting main |
| **Commit** | Save a snapshot of your changes with a message |
| **Push** | Upload commits from your computer to GitHub |
| **Pull** | Download commits from GitHub to your computer |
| **Merge** | Combine changes from one branch into another |
| **PR (Pull Request)** | Request to merge your branch into main |
| **Main** | The official "production" branch (protected) |

---

## 🆘 Common Issues & Solutions

### Issue: "fatal: not a git repository"
**Solution:** You're not in the project folder. Run:
```bash
cd krafft
```

### Issue: "Your branch is ahead of 'origin/main' by 2 commits"
**Solution:** Push your changes:
```bash
git push origin feat/YOUR-BRANCH
```

### Issue: "nothing to commit, working tree clean"
**Solution:** You've already committed everything. Either you have no changes, or they're already saved.

### Issue: "fatal: The current branch feat/YOUR-BRANCH has no upstream branch"
**Solution:** First time pushing a new branch. Run:
```bash
git push -u origin feat/YOUR-BRANCH
```

### Issue: Git asking for password every time
**Solution:** Setup SSH key (instead of HTTPS). Google "GitHub SSH setup for Windows".

### Issue: "CONFLICT" when merging main
**Solution:**
1. Open conflicted files
2. Look for `<<<<<<` and `>>>>>` markers
3. Delete the markers and keep correct code
4. Save files
5. Run `git add .` then `git commit -m "resolve: merge conflict"`

---

## 📝 Useful Git Commands

```bash
# See your current branch
git branch

# See all branches (local + remote)
git branch -a

# Switch branches
git checkout main
git checkout feat/YOUR-BRANCH

# Create and switch to new branch (one command)
git checkout -b feat/new-branch

# See what changed
git status           # Quick overview
git diff             # Detailed changes
git diff feat/YOUR-BRANCH...main  # Compare branches

# View commit history
git log              # Full history
git log --oneline    # Short history
git log -5           # Last 5 commits

# Undo things
git reset --soft HEAD~1    # Undo last commit, keep changes
git reset --hard HEAD~1    # Undo last commit, discard changes
git restore .              # Discard all unsaved changes (WARNING!)

# Fetch without pulling (see updates without merging)
git fetch origin

# See branches on GitHub
git fetch --all
git branch -r

# Delete local branch (after it's merged)
git branch -d feat/YOUR-BRANCH

# Rename current branch
git branch -m feat/old-name feat/new-name
```

---

## 🎯 Typical Full Workflow

```bash
# 1. Make sure you're on your feature branch
git checkout feat/YOUR-BRANCH

# 2. Start of day - sync with main
git merge main

# 3. Make changes to files...

# 4. Save your work
git add .
git commit -m "feat: add product form"
git push origin feat/YOUR-BRANCH

# 5. When feature is complete - create PR on GitHub

# 6. Yasin reviews and merges

# 7. You sync with updated main
git checkout main
git pull origin main

# 8. Continue to next feature
git checkout -b feat/another-feature
```

---

## 🔒 Important Reminders

⚠️ **NEVER DO:**
- `git push --force` (unless Yasin tells you to)
- Commit to `main` branch directly
- Commit `.env.local` or API keys
- Rewrite history after pushing (causes conflicts for others)

✅ **ALWAYS DO:**
- Work on your own feature branch
- Commit frequently with clear messages
- Pull main before starting work
- Push before going offline
- Create PR when feature is done
- Ask Yasin if stuck

---

## 📚 Learn More

- **Official Git Docs:** https://git-scm.com/docs
- **GitHub Guides:** https://guides.github.com
- **Interactive Tutorial:** https://learngitbranching.js.org
- **Git Cheat Sheet:** https://github.github.com/training-kit/downloads/github-git-cheat-sheet.pdf

---

## 🆘 Still Stuck?

1. Check README.md & BRANCHES.md
2. Check CONTRIBUTING.md for conventions
3. Search Google for the error message
4. Ask in team WhatsApp group
5. Message Yasin directly if urgent

---

**Good luck! Happy coding! 🚀**
