import { useEffect, useState, type FormEvent } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import type { CurrencyCode, Trip } from '../types/expense';
import { CURRENCY_META, getInitials, MEMBER_SWATCHES } from '../utils/ledger';

interface MembersModalProps {
  isOpen: boolean;
  trip: Trip;
  trips: Trip[];
  onClose: () => void;
  onUpdateTripMeta: (name: string, dateRange: string, currency: CurrencyCode) => void;
  onAddMember: (name: string) => void;
  onRenameMember: (memberId: string, name: string) => void;
  onRemoveMember: (memberId: string) => void;
  onCreateTrip: (name: string, currency: CurrencyCode) => void;
  onSelectTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onResetSample: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'];

export function MembersModal({
  isOpen,
  trip,
  trips,
  onClose,
  onUpdateTripMeta,
  onAddMember,
  onRenameMember,
  onRemoveMember,
  onCreateTrip,
  onSelectTrip,
  onDeleteTrip,
  onResetSample,
}: MembersModalProps) {
  const [tripName, setTripName] = useState(trip.name);
  const [dateRange, setDateRange] = useState(trip.dateRange);
  const [currency, setCurrency] = useState<CurrencyCode>(trip.currency);
  const [newFriendName, setNewFriendName] = useState('');
  const [newTripName, setNewTripName] = useState('');
  const [newTripCurrency, setNewTripCurrency] = useState<CurrencyCode>('USD');
  const [memberWarning, setMemberWarning] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTripName(trip.name);
    setDateRange(trip.dateRange);
    setCurrency(trip.currency);
    setMemberWarning(null);
    setConfirmReset(false);
  }, [isOpen, trip]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isMemberInUse = (memberId: string) =>
    trip.expenses.some(
      (exp) =>
        exp.paidById === memberId || exp.participantIds.includes(memberId)
    );

  const handleSaveTripMeta = (e: FormEvent) => {
    e.preventDefault();
    onUpdateTripMeta(
      tripName.trim() || trip.name,
      dateRange.trim() || 'Group Trip',
      currency
    );
  };

  const handleAddFriendSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    onAddMember(newFriendName.trim());
    setNewFriendName('');
    setMemberWarning(null);
  };

  const handleTryRemoveMember = (memberId: string, name: string) => {
    if (trip.members.length <= 2) {
      setMemberWarning('A group trip needs at least 2 travelers.');
      return;
    }
    if (isMemberInUse(memberId)) {
      setMemberWarning(
        `${name} is linked to existing receipts. Edit or remove those receipts before removing them.`
      );
      return;
    }
    setMemberWarning(null);
    onRemoveMember(memberId);
  };

  const handleCreateTripSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTripName.trim()) return;
    onCreateTrip(newTripName.trim(), newTripCurrency);
    setNewTripName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <h2
            id="group-modal-title"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Friends & Trip Settings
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

        <div className="p-6 space-y-8">
          {/* Section 1: Travelers in Current Trip */}
          <section aria-labelledby="travelers-section-heading">
            <h3
              id="travelers-section-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Travelers in {trip.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add friends or edit names. Changes update all receipts and balances automatically.
            </p>

            <form
              onSubmit={handleAddFriendSubmit}
              className="mt-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                placeholder="Add friend's name..."
                aria-label="New friend's name"
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Friend</span>
              </button>
            </form>

            {memberWarning && (
              <p
                role="alert"
                className="mt-2.5 px-3 py-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg"
              >
                {memberWarning}
              </p>
            )}

            <ul className="mt-3 border border-slate-200 rounded-lg divide-y divide-slate-100">
              {trip.members.map((m) => {
                const swatch = MEMBER_SWATCHES[m.swatchIndex % MEMBER_SWATCHES.length];
                const inUse = isMemberInUse(m.id);

                return (
                  <li
                    key={m.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-semibold shrink-0 ${swatch}`}
                        aria-hidden="true"
                      >
                        {getInitials(m.name)}
                      </span>
                      <input
                        type="text"
                        value={m.name}
                        aria-label={`Rename ${m.name}`}
                        onChange={(e) => onRenameMember(m.id, e.target.value)}
                        className="w-full px-2 py-1 text-sm font-medium text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-700 focus:bg-white rounded focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {inUse && (
                        <span className="text-[11px] text-slate-400">
                          Active on receipts
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTryRemoveMember(m.id, m.name)}
                        aria-label={`Remove ${m.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Section 2: Current Trip Details */}
          <section
            aria-labelledby="trip-details-heading"
            className="pt-6 border-t border-slate-200"
          >
            <h3
              id="trip-details-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Current Trip Details
            </h3>
            <form
              onSubmit={handleSaveTripMeta}
              className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor="trip-name-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Trip Name
                </label>
                <input
                  id="trip-name-input"
                  type="text"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="trip-dates-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Dates / Subtitle
                </label>
                <input
                  id="trip-dates-input"
                  type="text"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="trip-currency-select"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Currency
                </label>
                <select
                  id="trip-currency-select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {CURRENCY_META[code].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-12 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Update Trip Info
                </button>
              </div>
            </form>
          </section>

          {/* Section 3: Switch or Start a New Trip */}
          <section
            aria-labelledby="saved-trips-heading"
            className="pt-6 border-t border-slate-200 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  id="saved-trips-heading"
                  className="text-sm font-semibold text-slate-900"
                >
                  Saved Trips
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Switch between trips or start a fresh ledger.
                </p>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSample();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Confirm Restore Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restore Sample Trip</span>
                </button>
              )}
            </div>

            <ul className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {trips.map((t) => {
                const isActive = t.id === trip.id;
                return (
                  <li
                    key={t.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrip(t.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {t.name}
                        {isActive && (
                          <span className="ml-2 text-xs font-normal text-blue-700">
                            · Current
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {t.members.length} travelers · {t.expenses.length} entries ·{' '}
                        {t.currency}
                      </div>
                    </button>

                    {trips.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteTrip(t.id)}
                        aria-label={`Delete trip ${t.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <form
              onSubmit={handleCreateTripSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                type="text"
                value={newTripName}
                onChange={(e) => setNewTripName(e.target.value)}
                placeholder="New trip name (e.g. Lisbon Long Weekend)..."
                aria-label="New trip name"
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <select
                aria-label="New trip currency"
                value={newTripCurrency}
                onChange={(e) => setNewTripCurrency(e.target.value as CurrencyCode)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Trip</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
