import db, { getCards } from '../db/database.js';
import { DeckService } from './DeckService.js';
import { TransactionService } from './TransactionService.js';

export const tools = [
  {
    type: 'function',
    function: {
      name: 'query_cards',
      description: 'Search for cards in the inventory with filters.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Partial name of the card' },
          type: { type: 'string', enum: ['supporter', 'item', 'stadium', 'energy', 'tool'], description: 'Card type' },
          regulation: { type: 'string', description: 'Regulation mark (e.g., G, F, H)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_decks',
      description: 'List all existing decks.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_deck_details',
      description: 'Get details of a specific deck including its cards.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'The ID of the deck' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_deck',
      description: 'Create a new deck.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Name of the deck' },
          description: { type: 'string', description: 'Description of the deck' },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_to_deck',
      description: 'Add a card to a deck.',
      parameters: {
        type: 'object',
        properties: {
          deckId: { type: 'number', description: 'The ID of the deck' },
          cardId: { type: 'number', description: 'The ID of the card' },
          quantity: { type: 'number', description: 'Quantity to add' },
        },
        required: ['deckId', 'cardId', 'quantity'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'remove_from_deck',
      description: 'Remove a card from a deck.',
      parameters: {
        type: 'object',
        properties: {
          deckId: { type: 'number', description: 'The ID of the deck' },
          cardId: { type: 'number', description: 'The ID of the card' },
          quantity: { type: 'number', description: 'Quantity to remove' },
        },
        required: ['deckId', 'cardId', 'quantity'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_inventory_summary',
      description: 'Get a summary of the total inventory.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_sql',
      description: 'Run a read-only SQL SELECT query on the database for complex information not covered by other tools.',
      parameters: {
        type: 'object',
        properties: {
          sql: { type: 'string', description: 'The SQL SELECT query to execute' },
        },
        required: ['sql'],
      },
    },
  },
];

export class ToolService {
  static async executeTool(name: string, args: any) {
    console.log(`Executing tool: ${name}`, args);
    switch (name) {
      case 'query_cards':
        return getCards(args);
      case 'list_decks':
        return DeckService.getAllDecks();
      case 'get_deck_details':
        return DeckService.getDeckById(args.id);
      case 'create_deck':
        const id = DeckService.createDeck(args.name, args.description);
        return { id, name: args.name, description: args.description };
      case 'add_to_deck':
        DeckService.addCardToDeck(args.deckId, args.cardId, args.quantity);
        return { success: true };
      case 'remove_from_deck':
        DeckService.removeCardFromDeck(args.deckId, args.cardId, args.quantity);
        return { success: true };
      case 'get_inventory_summary':
        return db.prepare(`
          SELECT 
            SUM(available) as totalAvailable,
            SUM(inDeck) as totalInDecks,
            COUNT(*) as uniqueCards
          FROM cards
        `).get();
      case 'run_sql':
        if (!args.sql.trim().toLowerCase().startsWith('select')) {
          throw new Error('Only SELECT queries are allowed for safety.');
        }
        return db.prepare(args.sql).all();
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
}
