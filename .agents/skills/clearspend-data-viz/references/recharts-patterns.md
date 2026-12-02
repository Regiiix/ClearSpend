# ClearSpend Recharts & Data Visualization Patterns

Reference implementations modeled on `src/components/dashboard/SpendingChart.tsx`, `src/components/dashboard/BalanceTrajectoryCard.tsx`, `src/components/dashboard/EarningsGaugeCard.tsx`, and `src/components/budget/BudgetProgressBar.tsx`.

## 1. Next.js SSR Mount Guard

```tsx
const [isMounted, setIsMounted] = useState(false);

useEffect(() => {
  setIsMounted(true);
}, []);

<div className="w-full h-36 pt-2">
  {isMounted ? (
    <ResponsiveContainer width="100%" height="100%">
      {/* Recharts chart */}
    </ResponsiveContainer>
  ) : (
    <div className="w-full h-full rounded-2xl bg-secondary/40 animate-pulse" aria-hidden="true" />
  )}
</div>
```

## 2. Screen-Reader Summary + View Switcher

```tsx
<div role="group" aria-label="Visualization View Mode" className="flex items-center p-1 bg-secondary/70 border border-border/60 rounded-2xl text-xs">
  <button
    type="button"
    onClick={() => setViewMode('chart')}
    aria-pressed={viewMode === 'chart'}
    className="..."
  >
    Chart
  </button>
  <button
    type="button"
    onClick={() => setViewMode('table')}
    aria-pressed={viewMode === 'table'}
    className="..."
  >
    Data Table
  </button>
</div>

<p className="sr-only" aria-live="polite">
  {screenReaderSummary}
</p>
```

## 3. Semantic Data Table Alternative

```tsx
<div className="flex-1 overflow-x-auto rounded-2xl border border-border/60">
  <table className="w-full text-left text-sm">
    <caption className="sr-only">Spending by Category Data Table</caption>
    <thead>
      <tr className="border-b border-border/80 bg-secondary/50 text-[11px] uppercase tracking-wider text-muted-foreground">
        <th scope="col" className="py-3 px-4 font-bold">Category</th>
        <th scope="col" className="py-3 px-3 text-right font-bold">Transactions</th>
        <th scope="col" className="py-3 px-4 text-right font-bold">Total Amount</th>
        <th scope="col" className="py-3 px-4 text-right font-bold">Share</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-border/60">
      {/* Use formatCurrency(...) or `${currency.symbol}••••••` when isPrivacyMode is true */}
    </tbody>
  </table>
</div>
```

## 4. Privacy-Aware Custom Tooltip

```tsx
const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: CategoryItem }> }) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div
      role="tooltip"
      className="p-3 bg-card/95 backdrop-blur-md border border-border/80 rounded-2xl shadow-xl text-xs font-medium"
    >
      <p className="font-extrabold text-foreground text-sm">{data.name}</p>
      <p className="text-muted-foreground mt-1">
        {isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(data.amount, currency.symbol)} ({data.percentage}%)
      </p>
    </div>
  );
};
```

## 5. Safe Budget Progress Calculation

```tsx
const percentage = goal.limitAmount > 0 ? Math.round((goal.currentSpent / goal.limitAmount) * 100) : 0;
const barWidth = Math.min(Math.max(percentage, 0), 100);
```

- Always render `<div role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-valuetext={...}>`.
- Pair visual bar color with an icon (`CheckCircle`, `AlertTriangle`, `AlertCircle`) and status text (`"On Track"`, `"Nearing Limit"`, `"Over by ..."`).
