export type ExpenseCategory = 'lodging' | 'meals' | 'transit' | 'activities';

export type SplitMode = 'equal' | 'custom';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';

export interface Member {
  id: string;
  name: string;
  swatchIndex: number;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  /** Stored in smallest currency unit (cents for USD/EUR/GBP/CAD/AUD, yen for JPY). */
  amountUnits: number;
  date: string; // YYYY-MM-DD
  paidById: string;
  participantIds: string[];
  splitMode: SplitMode;
  /** Map of memberId -> amountUnits when splitMode === 'custom' */
  customShares?: Record<string, number>;
  /** True when this entry records a direct payback transfer rather than a shared trip cost */
  isSettlement?: boolean;
  notes?: string;
}

export interface Trip {
  id: string;
  name: string;
  dateRange: string;
  currency: CurrencyCode;
  members: Member[];
  expenses: Expense[];
}

export interface MemberBalance {
  member: Member;
  paidUnits: number;
  shareUnits: number;
  settlementPaidUnits: number;
  settlementReceivedUnits: number;
  /** Positive = owed money (gets back), Negative = owes money */
  netUnits: number;
}

export interface SettlementTransfer {
  from: Member;
  to: Member;
  amountUnits: number;
}

export interface CategorySummary {
  category: ExpenseCategory;
  totalUnits: number;
  count: number;
}
