import { useEffect, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  Member,
  SplitMode,
} from '../types/expense';
import {
  CATEGORY_LABELS,
  CURRENCY_META,
  formatMoney,
  formatUnitsToInput,
  getExpenseShares,
  getInitials,
  MEMBER_SWATCHES,
  parseMajorToUnits,
} from '../utils/ledger';

interface ExpenseModalProps {
  isOpen: boolean;
  currency: CurrencyCode;
  members: Member[];
  initialExpense: Expense | null;
  onClose: () => void;
  onSave: (expenseData: Omit<Expense, 'id'>, existingId?: string) => void;
}

const CATEGORIES: ExpenseCategory[] = ['lodging', 'meals', 'transit', 'activities'];

export function ExpenseModal({
  isOpen,
  currency,
  members,
  initialExpense,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('meals');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState('');
  const [paidById, setPaidById] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (initialExpense) {
      setTitle(initialExpense.title);
      setCategory(initialExpense.category);
      setAmountInput(formatUnitsToInput(initialExpense.amountUnits, currency));
      setDate(initialExpense.date);
      setPaidById(initialExpense.paidById);
      setParticipantIds(initialExpense.participantIds);
      setSplitMode(initialExpense.splitMode);

      const initialCustom: Record<string, string> = {};
      for (const m of members) {
        const units = initialExpense.customShares?.[m.id] ?? 0;
        initialCustom[m.id] = units > 0 ? formatUnitsToInput(units, currency) : '';
      }
      setCustomInputs(initialCustom);
    } else {
      setTitle('');
      setCategory('meals');
      setAmountInput('');
      setDate(new Date().toISOString().slice(0, 10));
      setPaidById(members[0]?.id ?? '');
      setParticipantIds(members.map((m) => m.id));
      setSplitMode('equal');
      setCustomInputs({});
    }
  }, [isOpen, initialExpense, members, currency]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalUnits = parseMajorToUnits(amountInput, currency);
  const meta = CURRENCY_META[currency];

  const previewShares = getExpenseShares({
    id: 'preview',
    title,
    category,
    amountUnits: totalUnits,
    date,
    paidById,
    participantIds,
    splitMode,
    customShares: Object.fromEntries(
      participantIds.map((id) => [id, parseMajorToUnits(customInputs[id] ?? '', currency)])
    ),
  });

  const customAllocatedUnits = participantIds.reduce(
    (sum, id) => sum + parseMajorToUnits(customInputs[id] ?? '', currency),
    0
  );
  const customRemainingUnits = totalUnits - customAllocatedUnits;

  const toggleParticipant = (memberId: string) => {
    setError(null);
    setParticipantIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSelectAll = () => {
    setError(null);
    setParticipantIds(members.map((m) => m.id));
  };

  const handleClearAll = () => {
    setError(null);
    setParticipantIds([]);
  };

  const handleSwitchSplitMode = (mode: SplitMode) => {
    setError(null);
    if (mode === 'custom' && splitMode === 'equal' && participantIds.length > 0) {
      const equalShares = getExpenseShares({
        id: 'seed',
        title,
        category,
        amountUnits: totalUnits,
        date,
        paidById,
        participantIds,
        splitMode: 'equal',
      });
      const nextInputs: Record<string, string> = {};
      for (const id of participantIds) {
        nextInputs[id] =
          totalUnits > 0 ? formatUnitsToInput(equalShares[id] ?? 0, currency) : '';
      }
      setCustomInputs(nextInputs);
    }
    setSplitMode(mode);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a receipt title or description.');
      return;
    }
    if (totalUnits <= 0) {
      setError('Enter a receipt amount greater than zero.');
      return;
    }
    if (!paidById) {
      setError('Select who paid for this receipt.');
      return;
    }
    if (participantIds.length === 0) {
      setError('Select at least one person who participated in this expense.');
      return;
    }

    if (splitMode === 'custom') {
      if (customRemainingUnits !== 0) {
        setError(
          `Custom shares must total ${formatMoney(totalUnits, currency)} (${
            customRemainingUnits > 0
              ? `${formatMoney(customRemainingUnits, currency)} unassigned`
              : `${formatMoney(Math.abs(customRemainingUnits), currency)} over`
          }).`
        );
        return;
      }
    }

    const customShares =
      splitMode === 'custom'
        ? Object.fromEntries(
            participantIds.map((id) => [
              id,
              parseMajorToUnits(customInputs[id] ?? '', currency),
            ])
          )
        : undefined;

    onSave(
      {
        title: title.trim(),
        category,
        amountUnits: totalUnits,
        date: date || new Date().toISOString().slice(0, 10),
        paidById,
        participantIds,
        splitMode,
        customShares,
      },
      initialExpense?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <h2
            id="expense-modal-title"
            className="font-display text-lg font-semibold text-slate-900"
          >
            {initialExpense ? 'Edit Receipt' : 'Add Shared Receipt'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 -mr-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Description */}
          <div>
            <label
              htmlFor="expense-title"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Receipt Description
            </label>
            <input
              id="expense-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Machiya Townhouse, Ramen Dinner, Express Train"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
            />
          </div>

          {/* Category segmented control */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Category
            </span>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-amount"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Total Amount ({currency})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500 pointer-events-none">
                  {meta.symbol}
                </span>
                <input
                  id="expense-amount"
                  type="number"
                  inputMode="decimal"
                  step={meta.decimals === 0 ? '1' : '0.01'}
                  min="0"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder={meta.decimals === 0 ? '0' : '0.00'}
                  className="w-full pl-9 pr-3.5 py-2.5 font-mono text-sm tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 font-mono text-sm tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
              />
            </div>
          </div>

          {/* Paid by */}
          <div>
            <label
              htmlFor="expense-payer"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Paid By
            </label>
            <select
              id="expense-payer"
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Participants & Split Mode */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-700">
                Who Participated ({participantIds.length}/{members.length})
              </span>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Split mode toggle */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-3">
              <button
                type="button"
                onClick={() => handleSwitchSplitMode('equal')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  splitMode === 'equal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Split Equally
              </button>
              <button
                type="button"
                onClick={() => handleSwitchSplitMode('custom')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  splitMode === 'custom'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Custom Amounts
              </button>
            </div>

            {/* Participant list */}
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {members.map((m) => {
                const checked = participantIds.includes(m.id);
                const swatch = MEMBER_SWATCHES[m.swatchIndex % MEMBER_SWATCHES.length];
                const shareUnits = previewShares[m.id] ?? 0;

                return (
                  <div
                    key={m.id}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                      checked ? 'bg-white' : 'bg-slate-50/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleParticipant(m.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer py-1"
                    >
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                        aria-hidden="true"
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-semibold shrink-0 ${swatch}`}
                        aria-hidden="true"
                      >
                        {getInitials(m.name)}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          checked
                            ? 'font-medium text-slate-900'
                            : 'text-slate-500'
                        }`}
                      >
                        {m.name}
                      </span>
                    </button>

                    {checked && splitMode === 'equal' && (
                      <span className="font-mono text-xs font-medium text-slate-600 tabular-nums shrink-0">
                        {formatMoney(shareUnits, currency)}
                      </span>
                    )}

                    {checked && splitMode === 'custom' && (
                      <div className="relative w-28 shrink-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400 pointer-events-none">
                          {meta.symbol}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step={meta.decimals === 0 ? '1' : '0.01'}
                          min="0"
                          aria-label={`Custom share for ${m.name}`}
                          value={customInputs[m.id] ?? ''}
                          onChange={(e) =>
                            setCustomInputs((prev) => ({
                              ...prev,
                              [m.id]: e.target.value,
                            }))
                          }
                          placeholder={meta.decimals === 0 ? '0' : '0.00'}
                          className="w-full pl-6 pr-2.5 py-1.5 font-mono text-xs tabular-nums text-right bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {splitMode === 'custom' && totalUnits > 0 && (
              <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-500">
                  Allocated: {formatMoney(customAllocatedUnits, currency)} /{' '}
                  {formatMoney(totalUnits, currency)}
                </span>
                <span
                  className={
                    customRemainingUnits === 0
                      ? 'text-emerald-700 font-medium'
                      : 'text-red-700 font-medium'
                  }
                >
                  {customRemainingUnits === 0
                    ? 'Exact match'
                    : customRemainingUnits > 0
                      ? `${formatMoney(customRemainingUnits, currency)} left`
                      : `${formatMoney(Math.abs(customRemainingUnits), currency)} over`}
                </span>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {initialExpense ? 'Save Changes' : 'Add Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
