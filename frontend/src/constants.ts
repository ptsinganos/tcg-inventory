export const PAGE_SIZE = 20;

export type View = 'cards' | 'decks' | 'add-card' | 'transactions' | 'maintenance';

export const VIEWS: Record<string, View> = {
  CARDS: 'cards',
  DECKS: 'decks',
  ADD_CARD: 'add-card',
  TRANSACTIONS: 'transactions',
  MAINTENANCE: 'maintenance'
};
