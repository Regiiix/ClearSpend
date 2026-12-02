# Product Specification: HCI-Optimized Budget & Financial Record System

## 1. Project Overview
A personal finance and budgeting application designed with a strict focus on Human-Computer Interaction (HCI) principles, cognitive load reduction, and universal accessibility. The system allows users to track income and expenses, set budget goals, and visualize their financial health through a frictionless, user-friendly interface.

## 2. Tech Stack
*   **Framework:** Next.js (App Router, React 18+)
*   **Styling:** Tailwind CSS (for responsive, atomic styling)
*   **UI Components:** shadcn/ui (Accessible, customizable radix-ui based components)
*   **Icons:** Lucide React (clean, scalable vector icons)
*   **Charts:** Recharts (accessible and responsive data visualization)
*   **State Management:** React Context or Zustand
*   **Form Handling:** React Hook Form + Zod (for robust validation and error handling)

## 3. HCI & UI/UX Core Principles (To be strictly applied)
*   **Hick’s Law (Decision Time):** Minimize choices on screen. The main dashboard should only display the most critical information (Current Balance, Recent Transactions, Add New button). Complex settings should be nested but easily discoverable.
*   **Fitts’s Law (Target Size):** Primary CTAs (like "Add Transaction") must be prominent, easily reachable (especially on mobile, preferably near the bottom), and have a minimum touch target size of 44x44px.
*   **Visibility of System Status:** Use immediate visual feedback. Include toast notifications for successful entries, skeleton loaders for data fetching, and clear empty states (e.g., "No transactions yet. Add one below!").
*   **Error Prevention & Recovery:** Implement real-time validation on forms (e.g., preventing negative numbers where they don't belong). Provide a clear "Undo" toast or confirmation dialog for destructive actions (like deleting a record).
*   **Cognitive Load Reduction:** Group related financial data (Income vs. Expense) using distinct but accessible color coding (e.g., soft green for positive, soft coral for negative). Avoid accounting jargon; use plain language (e.g., "Money In", "Money Out").

## 4. Accessibility (A11y) Requirements
*   **WCAG 2.1 AA Compliance:** Minimum contrast ratio of 4.5:1 for normal text.
*   **Keyboard Navigation:** All interactive elements (buttons, inputs, dropdowns) must be fully focusable and usable via the `Tab` key, with clearly visible focus rings.
*   **Screen Reader Support:** Use semantic HTML (`<main>`, `<nav>`, `<section>`). Apply `aria-labels` to icon-only buttons. Form inputs must have explicitly associated `<label>` tags.
*   **Data Visualization A11y:** Charts must include tabular data alternatives (a data table view toggle) or descriptive `aria-labels` summarizing the chart's trend.

## 5. Data Models
**Transaction Object:**
*   `id`: string (UUID)
*   `type`: enum ('income', 'expense')
*   `amount`: number
*   `category`: string (e.g., 'Groceries', 'Salary', 'Utilities')
*   `date`: string (ISO format)
*   `note`: string (optional)

**Budget Goal Object:**
*   `id`: string
*   `category`: string
*   `limitAmount`: number
*   `currentSpent`: number

## 6. App Structure & Routing (Next.js App Router)
*   **`/` (Dashboard):** High-level overview. Total balance card, quick-add action button, compact recent transactions list, and a simple spending pie chart.
*   **`/transactions`:** Detailed list view of all records with filtering (by date/category) and sorting capabilities.
*   **`/budget`:** Visual progress bars showing current spending against category limits.
*   **`/settings`:** User preferences, currency selection, and theme toggling (Light/Dark).

## 7. Component Specifications
### A. Global Layout
*   **Mobile:** Bottom navigation bar containing icons for Dashboard, Transactions, Budget, and Settings. A floating Action Button (FAB) anchored to the bottom right for "Add Transaction".
*   **Desktop:** Left-hand sidebar navigation.
*   **Theme:** Implement a Light/Dark mode toggle. Dark mode must use dark grays (e.g., `#121212`) rather than pure black to reduce eye strain.

### B. "Add Transaction" Flow (Focus on Frictionless Entry)
*   Triggered via a Modal (desktop) or Bottom Sheet (mobile).
*   **Fields:**
    *   Large, segmented control for "Income" vs "Expense" (default to Expense).
    *   Numeric keypad-friendly oversized input for `amount`.
    *   Dropdown with recognizable icons for `category`.
    *   Date picker (defaults to today).
*   **Action:** Large, full-width "Save Record" button.

### C. Dashboard Visuals
*   **Balance Card:** Large, highly legible typography for the total amount.
*   **Progress Bars:** Used in the budget section. Should change color gracefully (e.g., green -> yellow -> red) as the user approaches their limit. Must be color-blind friendly (use patterns or accompanying text like "80% used").

## 8. Instructions for Antigravity Implementation
1.  **Initialize Project:** Setup Next.js with Tailwind CSS and install `lucide-react`, `recharts`, `react-hook-form`, and `zod`.
2.  **UI Scaffolding:** Build the responsive shell (Sidebar for desktop, Bottom Nav for mobile). Ensure semantic `<nav>` and `<main>` tags are used.
3.  **State Setup:** Create a mock data store using React Context to hold an array of transactions and budget limits.
4.  **Component Build - Forms:** Create the `TransactionModal` ensuring Fitts's law (large inputs) and error prevention (Zod validation).
5.  **Component Build - Dashboard:** Implement the `BalanceCard`, `RecentTransactionsList`, and a `Recharts` Pie chart with accessible tooltips.
6.  **Polish:** Add focus states (`focus-visible:ring`), ensuring color contrast passes WCAG standards, and add toast notifications for user actions.