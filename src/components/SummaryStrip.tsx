import type { CurrencyCode, Expense, Member } from '../types/expense';
import { CATEGORY_LABELS, computeCategorySummaries, formatMoney } from '../utils/ledger';

interface SummaryStripProps {
  currency: CurrencyCode;
  members: Member[];
  expenses: Expense[];
  transferCount: number;
}

export function SummaryStrip({
  currency,
  members,
  expenses,
  transferCount,
}: SummaryStripProps) {
  const sharedExpenses = expenses.filter((e) => !e.isSettlement);
  const totalSpendUnits = sharedExpenses.reduce((acc, exp) => acc + exp.amountUnits, 0);
  const averagePerPerson =
    members.length > 0 ? Math.round(totalSpendUnits / members.length) : 0;

  const categoryBreakdown = computeCategorySummaries(expenses)
    .filter((c) => c.count > 0)
    .map((c) => `${c.count} ${CATEGORY_LABELS[c.category].toLowerCase()}`)
    .join(' · ');

  return (
    <section
      aria-label="Trip summary metrics"
      className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      <div className="p-5 sm:p-6">
        <div className="text-xs font-medium text-slate-500">Total Trip Spend</div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {formatMoney(totalSpendUnits, currency)}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          Across {members.length} {members.length === 1 ? 'traveler' : 'travelers'}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="text-xs font-medium text-slate-500">Receipts Logged</div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {sharedExpenses.length}
        </div>
        <div className="mt-1 text-xs text-slate-500 truncate">
          {categoryBreakdown || 'No receipts logged yet'}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="text-xs font-medium text-slate-500">Average Per Person</div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {formatMoney(averagePerPerson, currency)}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          Even baseline across group
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="text-xs font-medium text-slate-500">Minimum Transfers</div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {transferCount}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {transferCount === 0
            ? 'All balances are settled'
            : `${transferCount} ${transferCount === 1 ? 'payment settles' : 'payments settle'} all debts`}
        </div>
      </div>
    </section>
  );
}
