# Validation Plan: Shared Cards Architecture

## Automated Testing
1. **Migration Test:**
   - Create a test case that starts with the old schema (cards with `available` and `inDeck`).
   - Run the migration.
   - Assert that `total_owned` equals the previous `available + inDeck`.
2. **Logic Validation (Unit/Integration):**
   - **Test Case: Card Sharing**:
     - Add 4 copies of "Card X" to Inventory (`total_owned = 4`).
     - Add 4 copies of "Card X" to "Deck A".
     - Add 4 copies of "Card X" to "Deck B".
     - **Expectation**: Success (No "insufficient quantity" error).
   - **Test Case: Sufficiency Calculation**:
     - 4 owned, 4 in Deck A, 4 in Deck B -> Status should be "Shared".
     - 2 owned, 4 in Deck A -> Status should be "Missing".
     - 8 owned, 4 in Deck A, 4 in Deck B -> Status should be "OK".
3. **API Integrity:**
   - Ensure the AI Agent can still add cards to decks using its existing toolset.

## Manual Verification
1. **UI Status Indicators:**
   - Verify that cards in the `CardGrid` show the correct visual cues for "Shared" and "Missing" status.
2. **Deck Editor:**
   - Verify that the "Max 4" rule is still enforced within a single deck.
3. **Transaction Logs:**
   - Verify that adding/removing cards from decks no longer creates inventory movement logs (or logs them correctly as requirement changes).

## Regression Testing
- Verify that Bulk Import still works and correctly populates the new `total_owned` field.
- Verify that the Dashboard/Stats (if any) reflect the new pool model.
