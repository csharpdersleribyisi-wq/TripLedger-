/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { BalancePanel } from './components/BalancePanel';
import { ExpenseList } from './components/ExpenseList';
import { ExpenseModal } from './components/ExpenseModal';
import { MembersModal } from './components/MembersModal';
import { SettlementPanel } from './components/SettlementPanel';
import { SummaryStrip } from './components/SummaryStrip';
import { TopBar } from './components/TopBar';
import { createBlankTrip, SAMPLE_TRIP } from './data/sampleTrips';
import type {
  CurrencyCode,
  Expense,
  SettlementTransfer,
  Trip,
} from './types/expense';
import {
  CATEGORY_LABELS,
  computeCategorySummaries,
  computeMemberBalances,
  computeMinimumTransfers,
  formatMoney,
} from './utils/ledger';

const STORAGE_KEY = 'tripleger_state_v1';

interface StoredState {
  trips: Trip[];
  activeTripId: string;
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { trips: [SAMPLE_TRIP], activeTripId: SAMPLE_TRIP.id };
    }
    const parsed = JSON.parse(raw) as StoredState;
    if (
      Array.isArray(parsed.trips) &&
      parsed.trips.length > 0 &&
      typeof parsed.activeTripId === 'string'
    ) {
      return parsed;
    }
  } catch {
    // Fall back to sample trip if localStorage is unavailable or malformed
  }
  return { trips: [SAMPLE_TRIP], activeTripId: SAMPLE_TRIP.id };
}

export default function App() {
  const [state, setState] = useState<StoredState>(loadInitialState);
  const [selectedMemberFilter, setSelectedMemberFilter] = useState<string | null>(
    null
  );
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [groupModalOpen, setGroupModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeTrip = useMemo(
    () =>
      state.trips.find((t) => t.id === state.activeTripId) ?? state.trips[0],
    [state]
  );

  const updateActiveTrip = (updater: (trip: Trip) => Trip) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === activeTrip.id ? updater(t) : t
      ),
    }));
  };

  const balances = useMemo(
    () => computeMemberBalances(activeTrip.members, activeTrip.expenses),
    [activeTrip.members, activeTrip.expenses]
  );

  const transfers = useMemo(
    () => computeMinimumTransfers(balances),
    [balances]
  );

  const totalSpendUnits = useMemo(
    () =>
      activeTrip.expenses
        .filter((e) => !e.isSettlement)
        .reduce((acc, exp) => acc + exp.amountUnits, 0),
    [activeTrip.expenses]
  );

  const categorySummaries = useMemo(
    () => computeCategorySummaries(activeTrip.expenses).filter((c) => c.totalUnits > 0),
    [activeTrip.expenses]
  );

  const handleOpenNewExpense = () => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = (
    expenseData: Omit<Expense, 'id'>,
    existingId?: string
  ) => {
    updateActiveTrip((trip) => {
      if (existingId) {
        return {
          ...trip,
          expenses: trip.expenses.map((exp) =>
            exp.id === existingId ? { ...expenseData, id: existingId } : exp
          ),
        };
      }
      const created: Expense = {
        ...expenseData,
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      return {
        ...trip,
        expenses: [created, ...trip.expenses],
      };
    });
    setExpenseModalOpen(false);
    setEditingExpense(null);
  };

  const handleDeleteExpense = (expenseId: string) => {
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: trip.expenses.filter((exp) => exp.id !== expenseId),
    }));
  };

  const handleRecordSettlement = (transfer: SettlementTransfer) => {
    const settlementExpense: Expense = {
      id: `settle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `Transfer: ${transfer.from.name} to ${transfer.to.name}`,
      category: 'activities',
      amountUnits: transfer.amountUnits,
      date: new Date().toISOString().slice(0, 10),
      paidById: transfer.from.id,
      participantIds: [transfer.to.id],
      splitMode: 'equal',
      isSettlement: true,
    };
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: [settlementExpense, ...trip.expenses],
    }));
  };

  const handleUpdateTripMeta = (
    name: string,
    dateRange: string,
    currency: CurrencyCode
  ) => {
    updateActiveTrip((trip) => ({
      ...trip,
      name,
      dateRange,
      currency,
    }));
  };

  const handleAddMember = (name: string) => {
    updateActiveTrip((trip) => ({
      ...trip,
      members: [
        ...trip.members,
        {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name,
          swatchIndex: trip.members.length,
        },
      ],
    }));
  };

  const handleRenameMember = (memberId: string, name: string) => {
    updateActiveTrip((trip) => ({
      ...trip,
      members: trip.members.map((m) =>
        m.id === memberId ? { ...m, name } : m
      ),
    }));
  };

  const handleRemoveMember = (memberId: string) => {
    if (selectedMemberFilter === memberId) {
      setSelectedMemberFilter(null);
    }
    updateActiveTrip((trip) => ({
      ...trip,
      members: trip.members.filter((m) => m.id !== memberId),
    }));
  };

  const handleCreateTrip = (name: string, currency: CurrencyCode) => {
    const created = createBlankTrip(name, currency);
    setState((prev) => ({
      trips: [...prev.trips, created],
      activeTripId: created.id,
    }));
    setSelectedMemberFilter(null);
  };

  const handleSelectTrip = (tripId: string) => {
    setState((prev) => ({ ...prev, activeTripId: tripId }));
    setSelectedMemberFilter(null);
  };

  const handleDeleteTrip = (tripId: string) => {
    setState((prev) => {
      if (prev.trips.length <= 1) return prev;
      const remaining = prev.trips.filter((t) => t.id !== tripId);
      const nextActive =
        prev.activeTripId === tripId ? remaining[0].id : prev.activeTripId;
      return {
        trips: remaining,
        activeTripId: nextActive,
      };
    });
    setSelectedMemberFilter(null);
  };

  const handleResetSample = () => {
    setState((prev) => {
      const hasSample = prev.trips.some((t) => t.id === SAMPLE_TRIP.id);
      const nextTrips = hasSample
        ? prev.trips.map((t) => (t.id === SAMPLE_TRIP.id ? SAMPLE_TRIP : t))
        : [SAMPLE_TRIP, ...prev.trips];
      return {
        trips: nextTrips,
        activeTripId: SAMPLE_TRIP.id,
      };
    });
    setSelectedMemberFilter(null);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        onAddExpense={handleOpenNewExpense}
        onOpenGroupModal={() => setGroupModalOpen(true)}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* Trip Title & Workspace Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              {activeTrip.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500">
              <span>{activeTrip.dateRange}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeTrip.members.length}{' '}
                {activeTrip.members.length === 1 ? 'traveler' : 'travelers'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-slate-600">
                {activeTrip.currency}
              </span>
              {categorySummaries.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {categorySummaries
                      .map(
                        (c) =>
                          `${CATEGORY_LABELS[c.category]} ${formatMoney(
                            c.totalUnits,
                            activeTrip.currency
                          )}`
                      )
                      .join(' · ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {state.trips.length > 1 && (
              <select
                aria-label="Switch trip"
                value={activeTrip.id}
                onChange={(e) => handleSelectTrip(e.target.value)}
                className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {state.trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setGroupModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Users className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Manage Friends & Trip</span>
            </button>
          </div>
        </div>

        {/* 4-Column Summary Strip */}
        <SummaryStrip
          currency={activeTrip.currency}
          members={activeTrip.members}
          expenses={activeTrip.expenses}
          transferCount={transfers.length}
        />

        {/* Primary 2-Column Ledger & Settlement Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <ExpenseList
              currency={activeTrip.currency}
              members={activeTrip.members}
              expenses={activeTrip.expenses}
              selectedMemberFilter={selectedMemberFilter}
              onClearMemberFilter={() => setSelectedMemberFilter(null)}
              onSelectMemberFilter={setSelectedMemberFilter}
              onEditExpense={handleEditExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddExpense={handleOpenNewExpense}
            />
          </div>

          <div className="lg:col-span-5 space-y-6">
            <BalancePanel
              currency={activeTrip.currency}
              balances={balances}
              selectedMemberFilter={selectedMemberFilter}
              onToggleMemberFilter={(memberId) =>
                setSelectedMemberFilter((prev) =>
                  prev === memberId ? null : memberId
                )
              }
            />

            <SettlementPanel
              tripName={activeTrip.name}
              currency={activeTrip.currency}
              totalSpendUnits={totalSpendUnits}
              balances={balances}
              transfers={transfers}
              onRecordSettlement={handleRecordSettlement}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>TripLedger — Group trip split-expense calculator</span>
          <span>Changes are saved automatically in your browser.</span>
        </div>
      </footer>

      <ExpenseModal
        isOpen={expenseModalOpen}
        currency={activeTrip.currency}
        members={activeTrip.members}
        initialExpense={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <MembersModal
        isOpen={groupModalOpen}
        trip={activeTrip}
        trips={state.trips}
        onClose={() => setGroupModalOpen(false)}
        onUpdateTripMeta={handleUpdateTripMeta}
        onAddMember={handleAddMember}
        onRenameMember={handleRenameMember}
        onRemoveMember={handleRemoveMember}
        onCreateTrip={handleCreateTrip}
        onSelectTrip={handleSelectTrip}
        onDeleteTrip={handleDeleteTrip}
        onResetSample={handleResetSample}
      />
    </div>
  );
}
