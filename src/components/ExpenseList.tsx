import { useState } from 'react';
import {
  ArrowRightLeft,
  BedDouble,
  Pencil,
  Plus,
  Search,
  Ticket,
  Trash2,
  Train,
  Utensils,
  X,
} from 'lucide-react';
import type { CurrencyCode, Expense, ExpenseCategory, Member } from '../types/expense';
import { CATEGORY_LABELS, formatMoney, getExpenseShares } from '../utils/ledger';

interface ExpenseListProps {
  currency: CurrencyCode;
  members: Member[];
  expenses: Expense[];
  selectedMemberFilter: string | null;
  onClearMemberFilter: () => void;
  onSelectMemberFilter: (memberId: string | null) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
  onAddExpense: () => void;
}

type CategoryFilter = 'all' | ExpenseCategory;

const CATEGORY_TABS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'lodging', label: 'Lodging' },
  { key: 'meals', label: 'Meals' },
  { key: 'transit', label: 'Transit' },
  { key: 'activities', label: 'Activities' },
];

function CategoryIcon({
  category,
  isSettlement,
}: {
  category: ExpenseCategory;
  isSettlement?: boolean;
}) {
  if (isSettlement) {
    return <ArrowRightLeft className="w-4 h-4 text-emerald-700" aria-hidden="true" />;
  }
  switch (category) {
    case 'lodging':
      return <BedDouble className="w-4 h-4 text-slate-600" aria-hidden="true" />;
    case 'meals':
      return <Utensils className="w-4 h-4 text-slate-600" aria-hidden="true" />;
    case 'transit':
      return <Train className="w-4 h-4 text-slate-600" aria-hidden="true" />;
    case 'activities':
      return <Ticket className="w-4 h-4 text-slate-600" aria-hidden="true" />;
  }
}

export function ExpenseList({
  currency,
  members,
  expenses,
  selectedMemberFilter,
  onClearMemberFilter,
  onSelectMemberFilter,
  onEditExpense,
  onDeleteExpense,
  onAddExpense,
}: ExpenseListProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberById = new Map(members.map((m) => [m.id, m]));

  const filteredExpenses = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .filter((exp) => {
      if (categoryFilter !== 'all' && (exp.isSettlement || exp.category !== categoryFilter)) {
        return false;
      }
      if (selectedMemberFilter) {
        const involved =
          exp.paidById === selectedMemberFilter ||
          exp.participantIds.includes(selectedMemberFilter);
        if (!involved) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const payerName = memberById.get(exp.paidById)?.name.toLowerCase() ?? '';
        const matchesTitle = exp.title.toLowerCase().includes(q);
        const matchesPayer = payerName.includes(q);
        const matchesCategory = CATEGORY_LABELS[exp.category].toLowerCase().includes(q);
        if (!matchesTitle && !matchesPayer && !matchesCategory) return false;
      }
      return true;
    });

  const filteredMemberName = selectedMemberFilter
    ? memberById.get(selectedMemberFilter)?.name
    : null;

  return (
    <section
      id="receipts"
      aria-labelledby="receipts-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="receipts-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Shared Receipts Ledger
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Log lodging, meals, and transit costs and select who shared each expense.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Receipt</span>
          </button>
        </div>

        {/* Filter & Search Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Interactive segmented category tabs */}
          <div
            role="tablist"
            aria-label="Filter by expense category"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-48">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search receipts..."
                aria-label="Search receipts"
                className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
              />
            </div>

            <select
              aria-label="Filter by traveler"
              value={selectedMemberFilter ?? ''}
              onChange={(e) => onSelectMemberFilter(e.target.value || null)}
              className="py-1.5 px-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="">All travelers</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredMemberName && (
          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <span>
              Showing receipts involving{' '}
              <strong className="font-semibold text-slate-900">{filteredMemberName}</strong>
            </span>
            <button
              type="button"
              onClick={onClearMemberFilter}
              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear filter</span>
            </button>
          </div>
        )}
      </div>

      {/* Receipt Rows */}
      {filteredExpenses.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">
            {expenses.length === 0
              ? 'No trip receipts logged yet'
              : 'No receipts match your current filter'}
          </p>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {expenses.length === 0
              ? 'Add your first shared hotel, meal, or transit receipt to start calculating live per-person balances.'
              : 'Try switching back to All categories or clearing the search filter.'}
          </p>
          <div className="mt-5">
            {expenses.length === 0 ? (
              <button
                type="button"
                onClick={onAddExpense}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Receipt</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                  onClearMemberFilter();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filteredExpenses.map((exp) => {
            const payer = memberById.get(exp.paidById);
            const participantNames = exp.participantIds
              .map((id) => memberById.get(id)?.name.split(' ')[0])
              .filter(Boolean);
            const isAllMembers =
              members.length > 0 && exp.participantIds.length === members.length;
            const shares = getExpenseShares(exp);
            const firstShare = exp.participantIds[0] ? shares[exp.participantIds[0]] : 0;

            return (
              <li
                key={exp.id}
                className="group px-5 sm:px-6 py-4 hover:bg-slate-50/75 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      exp.isSettlement
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <CategoryIcon
                      category={exp.category}
                      isSettlement={exp.isSettlement}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {exp.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>
                        {exp.isSettlement
                          ? 'Settlement payment'
                          : CATEGORY_LABELS[exp.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{exp.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Paid by{' '}
                        <span className="font-medium text-slate-700">
                          {payer?.name ?? 'Unknown'}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {exp.isSettlement ? (
                        <span>
                          Settled to {participantNames.join(', ') || 'recipient'}
                        </span>
                      ) : (
                        <span>
                          Shared by{' '}
                          <span className="text-slate-700">
                            {isAllMembers
                              ? `All ${members.length} friends`
                              : participantNames.join(', ') || 'No participants'}
                          </span>
                          {exp.splitMode === 'custom' && ' (custom split)'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatMoney(exp.amountUnits, currency)}
                    </div>
                    {!exp.isSettlement && exp.participantIds.length > 0 && (
                      <div className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                        {exp.splitMode === 'equal'
                          ? `${formatMoney(firstShare, currency)} each`
                          : `${exp.participantIds.length} shares`}
                      </div>
                    )}
                  </div>

                  {confirmDeleteId === exp.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteExpense(exp.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      {!exp.isSettlement && (
                        <button
                          type="button"
                          onClick={() => onEditExpense(exp)}
                          aria-label={`Edit ${exp.title}`}
                          className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(exp.id)}
                        aria-label={`Delete ${exp.title}`}
                        className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
