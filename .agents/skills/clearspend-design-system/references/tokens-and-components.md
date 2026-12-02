# ClearSpend Design Tokens & Core Components

Source of truth: `src/app/globals.css`, `tailwind.config.js`, and `src/lib/constants.ts`.

## 1. CSS Custom Properties (`src/app/globals.css`)

| Token | Light (`:root`) | Dark (`.dark`) | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `#ECEAE3` | `#181B19` | Page canvas |
| `--foreground` | `#1B2321` | `#F2F1ED` | Primary text |
| `--card` | `#FFFFFF` | `#222624` | Card surfaces |
| `--card-foreground` | `#1B2321` | `#F2F1ED` | Card text |
| `--popover` | `#FFFFFF` | `#222624` | Flyouts & menus |
| `--primary` | `#315446` | `#4C7B68` | Primary CTA & focus |
| `--primary-hover` | `#264338` | `#5E947F` | Primary CTA hover |
| `--secondary` | `#F3F1EB` | `#2B302D` | Subtle control fills |
| `--secondary-foreground` | `#2C3532` | `#E0DFDA` | Secondary text |
| `--muted` | `#E2DFD6` | `#2E3431` | Muted surfaces |
| `--muted-foreground` | `#727D77` | `#94A09A` | Captions & labels |
| `--accent` | `#E8EFEA` | `#25332C` | Tinted highlights |
| `--accent-foreground` | `#315446` | `#9DC1B1` | Accent text |
| `--destructive` | `#dc2626` | `#ef4444` | Destructive state |
| `--border` / `--input` | `#E5E2D9` | `#2F3632` | Hairlines & inputs |
| `--ring` | `#315446` | `#4C7B68` | `:focus-visible` ring |
| `--income-surface` | `#DDF2E4` | `#1E3326` | Money In pill/badge bg |
| `--income-text` | `#226E3F` | `#7CE0A1` | Money In text |
| `--expense-surface` | `#FCE6E6` | `#381E22` | Money Out pill/badge bg |
| `--expense-text` | `#B83838` | `#F3989B` | Money Out text |

## 2. Tailwind Extensions & Utilities

- **Sage scale** (`sage-50` to `sage-900`): `#F4F7F5`, `#E8EFEA`, `#D4DFD8`, `#ADC1B6`, `#7A9A8B`, `#527767`, `#3D6657`, `#315446`, `#264338`, `#1C3129`.
- **Named colors**: `stonecanvas: '#ECEAE3'`, `charcoal: '#1B2321'`, `income.DEFAULT` / `income.surface`, `expense.DEFAULT` / `expense.surface`.
- **Border radius**: `2.5xl: '20px'`, `3xl: '24px'`, `4xl: '32px'`.
- **Touch targets**: `minHeight.touch: '44px'`, `minWidth.touch: '44px'`, plus `.touch-target` utility class in `globals.css`.
- **Shadows**: `.shadow-soft-card` and `.shadow-dock` in `src/app/globals.css`.

## 3. Categories & Currencies (`src/lib/constants.ts`)

### Expense Categories (`CATEGORIES`)
| ID | Name | Lucide Icon | Hex |
| :--- | :--- | :--- | :--- |
| `housing` | Housing & Rent | `Home` | `#264638` |
| `groceries` | Groceries | `ShoppingBasket` | `#3D6657` |
| `utilities` | Utilities & Bills | `Zap` | `#C88A2E` |
| `dining` | Dining Out | `Utensils` | `#C45A38` |
| `transportation` | Transportation | `Car` | `#3D7068` |
| `shopping` | Shopping | `ShoppingBag` | `#8F7E4F` |
| `entertainment` | Entertainment | `Film` | `#7E5265` |
| `healthcare` | Healthcare | `HeartPulse` | `#A84343` |
| `education` | Education | `GraduationCap` | `#476579` |
| `other-expense` | Other Expense | `CircleEllipsis` | `#55635C` |

### Income Categories (`CATEGORIES`)
| ID | Name | Lucide Icon | Hex |
| :--- | :--- | :--- | :--- |
| `salary` | Salary | `Briefcase` | `#247040` |
| `freelance` | Freelance & Side Gig | `Laptop` | `#3A7563` |
| `investments` | Investments | `TrendingUp` | `#4E8752` |
| `gifts` | Gifts & Awards | `Gift` | `#7A5E7B` |
| `refunds` | Refunds | `RefreshCw` | `#4A6D7C` |
| `other-income` | Other Income | `Coins` | `#5C7D68` |

### Supported Currencies (`CURRENCIES`)
`PHP` (`₱`, default), `USD` (`$`), `EUR` (`€`), `GBP` (`£`), `JPY` (`¥`), `CAD` (`CA$`), `AUD` (`A$`), `INR` (`₹`), `SGD` (`S$`).

## 4. Core Shell & Context Exports

- **Layout (`src/components/layout/`)**: `AppShell`, `Sidebar`, `BottomNav`, `TopHeader`.
- **UI Primitives (`src/components/ui/`)**: `BrandLogo`, `CategoryIcon`.
- **Contexts (`src/context/`)**:
  - `useFinance()` (`FinanceContext.tsx`): transactions, budget goals, wallet cards, `currency`, `isPrivacyMode`, `togglePrivacyMode`, modal triggers (`openAddModal`, `openAddCardModal`, `openSecurityModal`), and computed totals (`totalIncome`, `totalExpense`, `netBalance`, `spendingByCategory`).
  - `useTheme()` (`ThemeContext.tsx`): `theme` (`'light' | 'dark'`), `toggleTheme`.
  - `useToast()` (`ToastContext.tsx`): `showToast`, `removeToast`.
  - `useConfirmation()` (`ConfirmationContext.tsx`): `confirmAction`, `closeConfirmation`.
