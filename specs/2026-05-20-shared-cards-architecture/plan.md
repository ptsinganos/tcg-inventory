# Implementation Plan: Shared Cards Architecture

## Phase 1: Database Migration
1. **Backup & Preparation:** Ensure existing data is safely handled.
2. **Schema Update:**
   - Create a migration script to rename `available` to `total_owned` in the `cards` table.
   - Calculate the "true" `total_owned` by summing `available + inDeck` for every card before dropping `inDeck`.
   - Update `transaction_logs` to reflect changes in `total_owned` instead of `available`.
3. **Data Integrity:** Verify that the sum of `available` and `inDeck` correctly populates `total_owned`.

## Phase 2: Service Layer Refactoring
1. **DeckService Update:**
   - Modify `addCardToDeck` to only update the `deck_cards` table.
   - Remove logic that decrements inventory counts.
   - Modify `removeCardFromDeck` to only update `deck_cards`.
   - Update `deleteDeck` to only remove associations.
2. **TransactionService Update:**
   - Decouple deck operations from inventory transactions. Deck changes should no longer generate "inventory" type transactions, or they should be logged as "Deck Requirement" changes without affecting ownership counts.

## Phase 3: Sufficiency Logic & UI
1. **API Enhancements:**
   - Update `GET /api/cards` and `GET /api/decks/:id` to include sufficiency metadata.
   - Create a helper function/utility to calculate "Pool Status" (OK, Shared, Missing).
2. **Frontend Components:**
   - Update `CardGrid` and `DeckEditor` to display the new status indicators.
   - Use color-coding (e.g., Green for OK, Yellow for Shared, Red for Missing).
3. **AI Agent Updates:**
   - Update `toolDefinitions.ts` and `ToolService.ts` if any tool signatures change (e.g., if the agent expects `available` it should now see `total_owned`).

## Phase 4: Cleanup & Optimization
1. **Remove Deprecated Fields:** Fully remove the `inDeck` column from the database and types.
2. **Performance:** Audit the sufficiency calculations to ensure they don't slow down the main card list.
