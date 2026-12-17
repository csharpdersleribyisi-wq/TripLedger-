import type {
  CategorySummary,
  CurrencyCode,
  Expense,
  ExpenseCategory,
  Member,
  MemberBalance,
  SettlementTransfer,
} from '../types/expense';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; decimals: number; minorFactor: number }
> = {
  USD: { symbol: '$', label: 'USD ($)', decimals: 2, minorFactor: 100 },
  EUR: { symbol: '€', label: 'EUR (€)', decimals: 2, minorFactor: 100 },
  GBP: { symbol: '£', label: 'GBP (£)', decimals: 2, minorFactor: 100 },
  CAD: { symbol: 'C$', label: 'CAD (C$)', decimals: 2, minorFactor: 100 },
  AUD: { symbol: 'A$', label: 'AUD (A$)', decimals: 2, minorFactor: 100 },
  JPY: { symbol: '¥', label: 'JPY (¥)', decimals: 0, minorFactor: 1 },
};

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  lodging: 'Lodging',
  meals: 'Meals',
  transit: 'Transit',
  activities: 'Activities',
};

export const MEMBER_SWATCHES = [
  'bg-slate-800 text-white',
  'bg-blue-700 text-white',
  'bg-emerald-700 text-white',
  'bg-amber-700 text-white',
  'bg-rose-700 text-white',
  'bg-indigo-700 text-white',
  'bg-teal-700 text-white',
  'bg-stone-700 text-white',
];

export function formatMoney(
  units: number,
  currency: CurrencyCode,
  options?: { signed?: boolean }
): string {
  const meta = CURRENCY_META[currency];
  const isNeg = units < 0;
  const absVal = Math.abs(units) / meta.minorFactor;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(absVal);

  const prefix = isNeg ? '-' : options?.signed && units > 0 ? '+' : '';
  return `${prefix}${meta.symbol}${formatted}`;
}

export function parseMajorToUnits(raw: string, currency: CurrencyCode): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  const factor = CURRENCY_META[currency].minorFactor;
  return Math.round(parsed * factor);
}

export function formatUnitsToInput(units: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  if (meta.decimals === 0) return String(Math.round(units));
  return (units / meta.minorFactor).toFixed(meta.decimals);
}

/**
 * Compute per-participant shares for a single expense in integer smallest units.
 * Guarantees sum of returned shares === expense.amountUnits when participants exist.
 */
export function getExpenseShares(expense: Expense): Record<string, number> {
  const participants = expense.participantIds;
  if (participants.length === 0) return {};

  if (expense.splitMode === 'custom' && expense.customShares) {
    const result: Record<string, number> = {};
    for (const id of participants) {
      result[id] = Math.max(0, Math.round(expense.customShares[id] ?? 0));
    }
    return result;
  }

  const count = participants.length;
  const base = Math.floor(expense.amountUnits / count);
  let remainder = expense.amountUnits - base * count;

  // Place payer last when distributing remainder pennies so allocation is deterministic
  const ordered = [...participants].sort((a, b) => {
    if (a === expense.paidById) return 1;
    if (b === expense.paidById) return -1;
    return a.localeCompare(b);
  });

  const shares: Record<string, number> = {};
  for (const id of ordered) {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    shares[id] = base + extra;
  }
  return shares;
}

/**
 * Compute per-person balances across all trip expenses and settlement payments.
 */
export function computeMemberBalances(
  members: Member[],
  expenses: Expense[]
): MemberBalance[] {
  const map = new Map<string, MemberBalance>();
  for (const member of members) {
    map.set(member.id, {
      member,
      paidUnits: 0,
      shareUnits: 0,
      settlementPaidUnits: 0,
      settlementReceivedUnits: 0,
      netUnits: 0,
    });
  }

  for (const exp of expenses) {
    const payer = map.get(exp.paidById);
    const shares = getExpenseShares(exp);

    if (exp.isSettlement) {
      if (payer) {
        payer.settlementPaidUnits += exp.amountUnits;
        payer.netUnits += exp.amountUnits;
      }
      for (const [memberId, share] of Object.entries(shares)) {
        const recipient = map.get(memberId);
        if (recipient) {
          recipient.settlementReceivedUnits += share;
          recipient.netUnits -= share;
        }
      }
    } else {
      if (payer) {
        payer.paidUnits += exp.amountUnits;
        payer.netUnits += exp.amountUnits;
      }
      for (const [memberId, share] of Object.entries(shares)) {
        const participant = map.get(memberId);
        if (participant) {
          participant.shareUnits += share;
          participant.netUnits -= share;
        }
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Compute minimum transfers needed to settle all net balances using greedy debt matching.
 */
export function computeMinimumTransfers(
  balances: MemberBalance[]
): SettlementTransfer[] {
  const creditors = balances
    .filter((b) => b.netUnits > 0)
    .map((b) => ({ member: b.member, remaining: b.netUnits }))
    .sort((a, b) => b.remaining - a.remaining);

  const debtors = balances
    .filter((b) => b.netUnits < 0)
    .map((b) => ({ member: b.member, remaining: Math.abs(b.netUnits) }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amount = Math.min(debtor.remaining, creditor.remaining);

    if (amount > 0) {
      transfers.push({
        from: debtor.member,
        to: creditor.member,
        amountUnits: amount,
      });
    }

    debtor.remaining -= amount;
    creditor.remaining -= amount;

    if (debtor.remaining === 0) i += 1;
    if (creditor.remaining === 0) j += 1;
  }

  return transfers;
}

export function computeCategorySummaries(expenses: Expense[]): CategorySummary[] {
  const categories: ExpenseCategory[] = ['lodging', 'meals', 'transit', 'activities'];
  return categories.map((category) => {
    const matching = expenses.filter((e) => !e.isSettlement && e.category === category);
    return {
      category,
      totalUnits: matching.reduce((acc, item) => acc + item.amountUnits, 0),
      count: matching.length,
    };
  });
}

export function formatSettlementClipboardText(
  tripName: string,
  currency: CurrencyCode,
  totalSpendUnits: number,
  balances: MemberBalance[],
  transfers: SettlementTransfer[]
): string {
  const lines: string[] = [
    `${tripName} — Settlement Summary`,
    `Total shared spend: ${formatMoney(totalSpendUnits, currency)}`,
    '',
    'Per-person net balances:',
  ];

  for (const b of balances) {
    const status =
      b.netUnits > 0
        ? `gets back ${formatMoney(b.netUnits, currency)}`
        : b.netUnits < 0
          ? `owes ${formatMoney(Math.abs(b.netUnits), currency)}`
          : 'settled';
    lines.push(`- ${b.member.name}: ${status} (paid ${formatMoney(b.paidUnits, currency)})`);
  }

  lines.push('');
  if (transfers.length === 0) {
    lines.push('Everyone is settled up.');
  } else {
    lines.push(`Minimum transfers to settle (${transfers.length}):`);
    for (const t of transfers) {
      lines.push(`- ${t.from.name} -> ${t.to.name}: ${formatMoney(t.amountUnits, currency)}`);
    }
  }

  return lines.join('\n');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
