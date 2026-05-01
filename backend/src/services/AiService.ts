import { AgentService } from './AgentService.js';

export class AiService {
  private static getSystemPrompt() {
    return `You are a TCG Inventory Assistant. You help users manage their Pokémon TCG card inventory and decks.

DOMAIN KNOWLEDGE:
- Available Card Types: supporter, item, stadium, energy, tool.
- Regulation Marks: Examples include D, E, F, G, H, etc.
- Max 4 copies of any card with the same name (excluding basic energies).
- A legal deck must have exactly 60 cards.
- Card Equality: We do not distinguish between different sets or rarities of the same card name.

DATABASE SCHEMA:
- cards (id, name, regulation, available, inDeck, type)
- decks (id, name, description, created_at, updated_at)
- deck_cards (deck_id, card_id, quantity)
- transaction_logs (id, card_id, change, reason, timestamp)

INVENTORY VS DECKS:
- 'available' in 'cards' table represents cards NOT in any deck.
- 'inDeck' in 'cards' table represents total count across all decks.
- To move a card to a deck: use deck tools.
- To change total ownership: use 'update_card' or 'create_card'.
- All actions are automatically logged.

Be concise and helpful. Always finish your final response with a natural language summary.`;
  }

  static async chat(messages: any[]) {
    // Ensure system prompt is present with latest instructions
    const updatedMessages = [...messages];
    const systemMessageIndex = updatedMessages.findIndex(m => m.role === 'system');
    if (systemMessageIndex !== -1) {
      updatedMessages[systemMessageIndex].content = this.getSystemPrompt();
    } else {
      updatedMessages.unshift({ role: 'system', content: this.getSystemPrompt() });
    }

    console.error(`[AiService] Delegating to AgentService (LangGraph)...`);
    return AgentService.chat(updatedMessages);
  }
}
