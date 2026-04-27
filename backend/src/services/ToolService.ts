import db, { getCards, createCard, updateCard } from '../db/database.js';
import { DeckService } from './DeckService.js';
import { tools } from './toolDefinitions.js';

export { tools };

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
      case 'create_card':
        const newId = createCard({
          name: args.name,
          type: args.type,
          regulation: args.regulation || '-',
          available: args.available
        });
        return { id: newId, ...args };
      case 'update_card':
        updateCard(args.id, { available: args.available });
        return { success: true };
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
