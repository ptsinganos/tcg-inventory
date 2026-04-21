# Validation: Inventory & Deck Management

## Backend Validation
- **Filtering Unit Tests:** Verify that all combinations of filters (type, regulation, availability) return the expected card subsets.
- **Validation Unit Tests:** Ensure deck validation logic correctly rejects invalid quantities and deck sizes.
- **Logging Integration Tests:** Confirm that transactions are written to the log file for every inventory change.
- **API Tests:** Use supertest or similar to verify endpoint responses and status codes.

## Frontend Validation
- **Component Tests:** Verify `FilterSidebar` and `DeckEditor` states update correctly.
- **Mock Service Tests:** Ensure the frontend handles API responses and errors gracefully.

## Success Criteria
- [ ] All new backend services have >90% test coverage.
- [ ] Card listing responds within <200ms for all filter combinations.
- [ ] Decks cannot be saved if they violate validation rules.
- [ ] Every deck modification generates a corresponding entry in the transaction log.
