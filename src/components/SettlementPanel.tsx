import { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy } from 'lucide-react';
import type {
  CurrencyCode,
  MemberBalance,
  SettlementTransfer,
} from '../types/expense';
import {
  formatMoney,
  formatSettlementClipboardText,
  getInitials,
  MEMBER_SWATCHES,
} from '../utils/ledger';

interface SettlementPanelProps {
  tripName: string;
  currency: CurrencyCode;
  totalSpendUnits: number;
  balances: MemberBalance[];
  transfers: SettlementTransfer[];
  onRecordSettlement: (transfer: SettlementTransfer) => void;
}

export function SettlementPanel({
  tripName,
  currency,
  totalSpendUnits,
  balances,
  transfers,
  onRecordSettlement,
}: SettlementPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    const text = formatSettlementClipboardText(
      tripName,
      currency,
      totalSpendUnits,
      balances,
      transfers
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <section
      id="settlements"
      aria-labelledby="settlements-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
        <div>
          <h2
            id="settlements-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Settle-Up Plan
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {transfers.length === 0
              ? 'All balances are currently zeroed out.'
              : `Minimum ${transfers.length} ${transfers.length === 1 ? 'transfer' : 'transfers'} needed to settle every balance.`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span className="text-emerald-800">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy Summary</span>
            </>
          )}
        </button>
      </div>

      {transfers.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <CheckCircle2
            className="w-8 h-8 text-emerald-700 mx-auto"
            aria-hidden="true"
          />
          <p className="mt-2.5 text-sm font-semibold text-slate-900">
            Everyone is settled up
          </p>
          <p className="mt-1 text-xs text-slate-500">
            No remaining transfers are required for {tripName}.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {transfers.map((t) => {
            const fromSwatch =
              MEMBER_SWATCHES[t.from.swatchIndex % MEMBER_SWATCHES.length];
            const toSwatch =
              MEMBER_SWATCHES[t.to.swatchIndex % MEMBER_SWATCHES.length];

            return (
              <li
                key={`${t.from.id}-${t.to.id}`}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-semibold shrink-0 ${fromSwatch}`}
                    aria-hidden="true"
                  >
                    {getInitials(t.from.name)}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {t.from.name}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 text-slate-400 shrink-0"
                    aria-label="pays"
                  />
                  <span
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-semibold shrink-0 ${toSwatch}`}
                    aria-hidden="true"
                  >
                    {getInitials(t.to.name)}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {t.to.name}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatMoney(t.amountUnits, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRecordSettlement(t)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-emerald-700 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                  >
                    Mark Paid
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
