import type { CurrencyCode, MemberBalance } from '../types/expense';
import { formatMoney, getInitials, MEMBER_SWATCHES } from '../utils/ledger';

interface BalancePanelProps {
  currency: CurrencyCode;
  balances: MemberBalance[];
  selectedMemberFilter: string | null;
  onToggleMemberFilter: (memberId: string) => void;
}

export function BalancePanel({
  currency,
  balances,
  selectedMemberFilter,
  onToggleMemberFilter,
}: BalancePanelProps) {
  const maxAbsNet = Math.max(
    1,
    ...balances.map((b) => Math.abs(b.netUnits))
  );

  const sortedBalances = [...balances].sort((a, b) => b.netUnits - a.netUnits);

  return (
    <section
      id="balances"
      aria-labelledby="balances-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200">
        <h2
          id="balances-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          Live Per-Person Balances
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Paid out of pocket minus total shared costs. Click a traveler to filter receipts.
        </p>
      </div>

      {sortedBalances.length === 0 ? (
        <div className="p-6 text-sm text-slate-500 text-center">
          Add travelers to see per-person balances.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {sortedBalances.map((item) => {
            const isPositive = item.netUnits > 0;
            const isNegative = item.netUnits < 0;
            const barWidthPct = Math.round((Math.abs(item.netUnits) / maxAbsNet) * 100);
            const isSelected = selectedMemberFilter === item.member.id;
            const swatchClass =
              MEMBER_SWATCHES[item.member.swatchIndex % MEMBER_SWATCHES.length];

            return (
              <li key={item.member.id}>
                <button
                  type="button"
                  onClick={() => onToggleMemberFilter(item.member.id)}
                  className={`w-full text-left px-5 sm:px-6 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${swatchClass}`}
                        aria-hidden="true"
                      >
                        {getInitials(item.member.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.member.name}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          Paid {formatMoney(item.paidUnits, currency)} · Share{' '}
                          {formatMoney(item.shareUnits, currency)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isPositive
                            ? 'text-emerald-700'
                            : isNegative
                              ? 'text-red-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {formatMoney(item.netUnits, currency, { signed: true })}
                      </div>
                      <div
                        className={`text-xs font-medium mt-0.5 ${
                          isPositive
                            ? 'text-emerald-700'
                            : isNegative
                              ? 'text-red-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {isPositive ? 'Gets back' : isNegative ? 'Owes' : 'Settled'}
                      </div>
                    </div>
                  </div>

                  {/* Diverging zero-center balance bar */}
                  <div
                    className="mt-3 grid grid-cols-2 items-center h-1.5 bg-slate-100 rounded-full overflow-hidden"
                    aria-hidden="true"
                  >
                    <div className="flex justify-end h-full border-r border-slate-300">
                      {isNegative && (
                        <div
                          className="h-full bg-red-600 rounded-l-full"
                          style={{ width: `${barWidthPct}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-start h-full">
                      {isPositive && (
                        <div
                          className="h-full bg-emerald-600 rounded-r-full"
                          style={{ width: `${barWidthPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
