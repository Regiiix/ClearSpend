# ClearSpend — HCI-Optimized Budget & Financial Record System

A personal finance and budgeting application designed with a strict focus on **Human-Computer Interaction (HCI) principles**, **cognitive load reduction**, and **universal accessibility (WCAG 2.1 AA compliance)**.

---

## 🌟 Key Features & HCI Implementations

### 1. Hick’s Law (Decision Time Minimization)
* **High-Level Dashboard (`/`):** Surfaces only the most critical financial health indicators (Net Balance, Money In, Money Out, Recent Activity, and Category Spending) to prevent choice paralysis.
* **Progressive Disclosure:** Advanced filtering and full ledger inspection live under `/transactions`; spending caps and guardrails live under `/budget`; personalization and data import/export live under `/settings`.

### 2. Fitts’s Law (Target Size & Reachability)
* **Prominent Primary CTAs:** Primary "Add Transaction" triggers have minimum touch targets of 44×44px (reaching 56×56px on mobile).
* **Mobile Thumb Zone:** Floating Action Button (FAB) anchored to the bottom right and an ergonomic bottom navigation bar for comfortable one-handed mobile navigation.
* **Keypad-Friendly Form Inputs:** Oversized numeric amount input with dedicated currency prefix for rapid, frictionless mobile and desktop entry.

### 3. Visibility of System Status
* **Immediate Feedback:** Toast notifications on all create, update, and delete actions.
* **Contextual Empty States:** Informative empty state screens ("No transactions yet", "No budget targets set") with direct single-click action buttons.
* **Live Financial Calculations:** Balances, category aggregates, and budget percentage consumptions update instantly.

### 4. Error Prevention & Recovery
* **Strict Real-Time Validation:** React Hook Form powered by Zod schemas prevents zero/negative amounts, verifies date integrity, and validates categories before submission.
* **Destructive Action Recovery (Undo Buffer):** When a transaction is deleted, an immediate toast notification provides a 6-second **"Undo"** action that restores the record to its exact prior position.

### 5. Cognitive Load Reduction & Plain Language
* **Plain Language:** Replaced confusing accounting jargon with natural language: **"Money In"** (Income), **"Money Out"** (Expense), **"Net Balance"**, **"Budget Cap"**, and **"Remaining"**.
* **Visual Icon Recognition:** 16 distinct category icons (groceries, housing, dining, transport, salary, etc.) allow instant recognition at a glance.
* **Accessible Color Coding:** High-contrast soft emerald for positive inflow and soft rose for negative outflow.

### 6. Universal Accessibility (WCAG 2.1 AA Compliance)
* **Skip to Main Content Link:** Built-in skip link for keyboard users.
* **Visible Focus Indicators:** Dedicated `focus-visible:ring-2 focus-visible:ring-offset-2` on all interactive buttons, inputs, links, and selects.
* **Semantic HTML:** Native `<dialog>`, `<nav>`, `<header>`, `<main>`, `<section>`, and `<table>` elements with proper accessible names (`aria-label`, `aria-labelledby`, and `aria-describedby`).
* **Data Visualization Accessibility:** The spending breakdown includes a dual-mode toggle between an interactive **Visual Chart** (Recharts) and an **Accessible Data Table** with tabular markup (`<caption>`, `<th>`, `<td>`), plus screen-reader summaries.
* **Color-Blind Friendly Budget Bars:** Progress bars feature explicit text badges (**"On Track"**, **"Nearing Limit"**, **"Over Budget"**) and percentage indicators alongside color transitions (Green → Amber → Red).
* **Eye-Strain Reduction Dark Mode:** Dark theme uses dark grays (`#121212`, `#1e1e1e`) instead of pure black to eliminate harsh contrast and eye strain.

---

## 🛠️ Tech Stack
* **Framework:** Next.js 14 (App Router)
* **Language:** TypeScript
* **Styling:** Tailwind CSS (with CSS variables and `@layer base`)
* **State Management:** React Context API with LocalStorage persistence & Sample Seed Data
* **Form Handling:** React Hook Form + Zod
* **Icons:** Lucide React
* **Data Visualization:** Recharts
* **Modern Web Standards:** Native `<dialog>` modal with backdrop scroll containment (`overscroll-behavior: contain`)

---

## 🚀 Getting Started

### 1. Installation
```bash
npm install
```

### 2. Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Production Build
```bash
npm run build
npm run start
```
