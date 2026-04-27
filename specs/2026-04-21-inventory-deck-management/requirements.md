# Requirements: Inventory & Deck Management

## Scope
- **Advanced Card Listing:** Support filtering by type, regulation, and availability. All versions of a card are treated as equal.
- **Deck Management:** Create, Read, Update, and Delete (CRUD) operations for decks.
- **Strict Deck Validation:** Enforce TCG rules:
    - Maximum 4 copies of any card with the same name (excluding basic energies).
    - Total deck size must be exactly 60 cards for a legal deck (though drafts can be smaller).
- **Inventory Tracking:** Real-time tracking of card quantities (total owned vs. available for use in decks).
- **Universal Transaction Logging:** Every change to the database must be logged:
    - Card creations and manual modifications.
    - Bulk imports via CSV.
    - Deck composition changes.

## Decisions
- **Server-Side Filtering:** Advanced filtering will be handled by the backend to ensure scalability.
- **Centralized Validation:** Deck validation logic resides in the backend `DeckService` to ensure data integrity.
- **Immutable Audit Trail:** Use the `TransactionService` to log all mutations to a local file/table for auditability.

## Context
Following the successful setup of the foundation in Phase 1, Phase 2 focuses on the core utility of the application: managing the collection and building decks. This phase prepares the data layer for the AI integration in Phase 3.
