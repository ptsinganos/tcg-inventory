export const VERSION = '1.0.0';

export type CardType = string;

export interface CardTypeRecord {
  id: number;
  name: string;
}

export interface Card {
  id?: number;
  name: string;
  regulation: string;
  total_owned: number;
  type: CardType;
  // Sufficiency metadata
  max_needed?: number;
  cumulative_needed?: number;
  pool_status?: 'OK' | 'Shared' | 'Missing';
}

export interface Deck {
  id: number;
  name: string;
  description?: string;
  cardIds: number[];
}

export interface InventoryItem {
  id: number;
  cardId: number;
  quantity: number;
  location: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  name?: string;
  tool_call_id?: string;
}

export interface InventoryCsvRecord {
  ID: string;
  Name: string;
  Regulation: string;
  'Total Owned': string;
  /** @deprecated */
  Available: string;
  /** @deprecated */
  'In deck': string;
  Type: string;
}

export interface DeckCsvRecord {
  ID: string;
  Name: string;
  Description: string;
}

export interface DeckCardCsvRecord {
  'Deck ID': string;
  'Card ID': string;
  Quantity: string;
}
