# Requirements: Inventory & Deck Management

## Scope
- **Advanced Card Listing:** Support filtering by type, regulation, and availability. Performance should be optimized for large collections.
- **Deck Management:** Create, Read, Update, and Delete (CRUD) operations for decks.
- **Complex Deck Validation:** Enforce rules such as card quantity limits (e.g., max 4 of a specific card) and total deck size.
- **Inventory Tracking:** Real-time tracking of card quantities (total owned vs. available for use in decks).
- **Transaction Logging:** Every change to the inventory or deck composition must be logged to a local file for auditability.

## Decisions
- **Server-Side Filtering:** Advanced filtering will be handled by the backend to ensure scalability and consistent behavior.
- **Centralized Validation:** Deck validation logic will reside in the backend to ensure data integrity, with frontend mirrors for immediate feedback.
- **Local Logging:** Use a simple file-based logging system as specified in the tech stack for Phase 2.

## Context
Following the successful setup of the foundation in Phase 1, Phase 2 focuses on the core utility of the application: managing the collection and building decks. This phase prepares the data layer for the AI integration in Phase 3.
