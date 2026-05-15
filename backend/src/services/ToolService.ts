import db, { getCards, createCard, updateCard } from '../db/database.js';
import { DeckService } from './DeckService.js';
import { tools } from './toolDefinitions.js';

export { tools };

export class ToolService {
  static async executeTool(name: string, args: any) {
    console.log(`Executing tool: ${name}`, args);
    let result;
    switch (name) {
      case 'query_cards':
        result = getCards(args);
        break;
      case 'list_decks':
        result = DeckService.getAllDecks();
        break;
      case 'get_deck_details':
        result = DeckService.getDeckById(args.id);
        break;
      case 'create_deck':
        const newDeckId = DeckService.createDeck(args.name, args.description);
        result = { id: newDeckId, name: args.name, description: args.description };
        break;
      case 'update_deck':
        DeckService.updateDeck(args.id, args.name, args.description);
        result = { success: true };
        break;
      case 'add_to_deck':
        DeckService.addCardToDeck(args.deckId, args.cardId, args.quantity);
        result = { success: true };
        break;
      case 'remove_from_deck':
        DeckService.removeCardFromDeck(args.deckId, args.cardId, args.quantity);
        result = { success: true };
        break;
      case 'get_inventory_summary':
        result = db.prepare(`
          SELECT 
            SUM(available) as totalAvailable,
            SUM(inDeck) as totalInDecks,
            COUNT(*) as uniqueCards
          FROM cards
        `).get();
        break;
      case 'create_card':
        const newCardId = createCard({
          name: args.name,
          type: args.type,
          regulation: args.regulation || 'G',
          available: args.available
        });
        result = { id: newCardId, ...args };
        break;
      case 'update_card':
        console.log(args)
        const { id, ...updates } = args;
        updateCard(id, updates);
        result = { success: true };
        break;
      case 'delete_deck':
        DeckService.deleteDeck(args.id);
        result = { success: true };
        break;
      case 'run_sql':
        if (!args.sql.trim().toLowerCase().startsWith('select')) {
          throw new Error('Only SELECT queries are allowed for safety.');
        }
        result = db.prepare(args.sql).all();
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
    console.log(`Tool output: ${name}`, JSON.stringify(result, null, 2));
    return result;
  }
}
