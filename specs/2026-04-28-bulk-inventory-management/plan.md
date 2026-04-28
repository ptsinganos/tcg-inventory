# Plan: Bulk Inventory Management

## Task Group 1: Backend Import Logic
1. Enhance `importCsv.ts` to support a "Replace" mode.
2. Implement the dependency-aware logic:
   - Load cards.
   - Calculate `available = total_available + in_decks`.
   - Load decks and cards-in-decks.
   - For each card in a deck, decrement `available` and increment `inDeck`.
3. Wrap the operation in a database transaction to ensure atomicity.

## Task Group 2: Bulk Import API
1. Add a `POST /api/inventory/import` endpoint that accepts CSV files or triggers a re-read from a specific directory.
2. Add a `DELETE /api/inventory` (protected/internal) if needed for the "Replace" logic.

## Task Group 3: Frontend Maintenance UI
1. Create a `Maintenance` component.
2. Add "Export CSV" and "Import CSV" buttons.
3. Implement the "Replace Inventory" workflow with confirmation dialogs.

## Task Group 4: Verification
1. Integration tests with sample CSVs.
2. Verify total card counts remain consistent after import.
