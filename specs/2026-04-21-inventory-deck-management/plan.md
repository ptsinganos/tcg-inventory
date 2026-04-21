# Plan: Inventory & Deck Management

1. **Backend Foundation & Database**
    - [ ] Update SQLite schema to support deck structures and transaction logs.
    - [ ] Extend `database.ts` with methods for advanced card querying (filters for type, rarity, set).
    - [ ] Implement `TransactionService` for logging inventory changes.

2. **API Development**
    - [ ] Create `/api/cards` endpoint with query parameters for advanced filtering.
    - [ ] Create `/api/decks` CRUD endpoints.
    - [ ] Implement validation middleware for deck creation/updates.
    - [ ] Create `/api/inventory` summary endpoint.

3. **Frontend Advanced Filtering**
    - [ ] Create `FilterSidebar` component with controls for type, regulation, and availability.
    - [ ] Implement card grid with server-side pagination and filtering integration.

4. **Frontend Deck Management**
    - [ ] Build `DeckList` and `DeckEditor` views.
    - [ ] Implement "Add to Deck" logic with real-time inventory availability checks.
    - [ ] Integrate deck validation feedback in the UI.

5. **Final Integration & Testing**
    - [ ] Perform end-to-end wiring of all components.
    - [ ] Ensure transaction logs are correctly updated during all operations.
