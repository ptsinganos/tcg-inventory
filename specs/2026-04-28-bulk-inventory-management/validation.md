# Validation: Bulk Inventory Management

## Success Criteria
- [ ] User can upload a set of CSVs and see their entire inventory updated.
- [ ] Deck compositions are preserved and card counts (available/in-deck) are correct.
- [ ] Database is not left in a broken state if the import fails.
- [ ] Transaction logs reflect the bulk import as a special event.

## Automated Tests
- [ ] `backend/src/scripts/importCsv.test.ts` updated to cover "Replace" logic.
- [ ] Integration tests for the import API.

## Manual Verification
- [ ] Export current inventory (if possible) or use provided CSVs.
- [ ] Run "Replace Inventory".
- [ ] Verify the grid and deck list match the CSV data.
