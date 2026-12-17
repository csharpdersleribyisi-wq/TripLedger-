import type { Trip } from '../types/expense';

export const SAMPLE_TRIP: Trip = {
  id: 'trip-kyoto-autumn',
  name: 'Kyoto & Osaka Week',
  dateRange: 'Oct 12 – Oct 18',
  currency: 'USD',
  members: [
    { id: 'm-maya', name: 'Maya Lin', swatchIndex: 0 },
    { id: 'm-liam', name: 'Liam Brooks', swatchIndex: 1 },
    { id: 'm-priya', name: 'Priya Nair', swatchIndex: 2 },
    { id: 'm-noah', name: 'Noah Vance', swatchIndex: 3 },
  ],
  expenses: [
    {
      id: 'exp-1',
      title: 'Higashiyama Machiya Townhouse (4 nights)',
      category: 'lodging',
      amountUnits: 86400, // $864.00
      date: '2026-10-12',
      paidById: 'm-maya',
      participantIds: ['m-maya', 'm-liam', 'm-priya', 'm-noah'],
      splitMode: 'equal',
    },
    {
      id: 'exp-2',
      title: 'Haruka Airport Express Passes',
      category: 'transit',
      amountUnits: 11200, // $112.00
      date: '2026-10-12',
      paidById: 'm-liam',
      participantIds: ['m-maya', 'm-liam', 'm-priya', 'm-noah'],
      splitMode: 'equal',
    },
    {
      id: 'exp-3',
      title: 'Pontocho Alley Izakaya Dinner',
      category: 'meals',
      amountUnits: 18650, // $186.50
      date: '2026-10-13',
      paidById: 'm-priya',
      participantIds: ['m-maya', 'm-liam', 'm-priya', 'm-noah'],
      splitMode: 'equal',
    },
    {
      id: 'exp-4',
      title: 'Arashiyama E-Bike Rentals & Bamboo Entry',
      category: 'activities',
      amountUnits: 7800, // $78.00
      date: '2026-10-14',
      paidById: 'm-liam',
      participantIds: ['m-maya', 'm-liam', 'm-noah'],
      splitMode: 'equal',
    },
    {
      id: 'exp-5',
      title: 'Nishiki Market Tasting & Matcha Flight',
      category: 'meals',
      amountUnits: 6400, // $64.00
      date: '2026-10-15',
      paidById: 'm-maya',
      participantIds: ['m-maya', 'm-priya'],
      splitMode: 'equal',
    },
    {
      id: 'exp-6',
      title: 'Shinkansen & Osaka Metro Day Cards',
      category: 'transit',
      amountUnits: 9420, // $94.20
      date: '2026-10-16',
      paidById: 'm-noah',
      participantIds: ['m-maya', 'm-liam', 'm-priya', 'm-noah'],
      splitMode: 'equal',
    },
    {
      id: 'exp-7',
      title: 'Dotonbori Okonomiyaki & Late Ramen',
      category: 'meals',
      amountUnits: 9840, // $98.40
      date: '2026-10-17',
      paidById: 'm-priya',
      participantIds: ['m-liam', 'm-priya', 'm-noah'],
      splitMode: 'equal',
    },
  ],
};

export function createBlankTrip(name: string, currency: Trip['currency']): Trip {
  return {
    id: `trip-${Date.now()}`,
    name: name.trim() || 'Untitled Group Trip',
    dateRange: 'New Trip',
    currency,
    members: [
      { id: `m-${Date.now()}-1`, name: 'Friend 1', swatchIndex: 0 },
      { id: `m-${Date.now()}-2`, name: 'Friend 2', swatchIndex: 1 },
    ],
    expenses: [],
  };
}
