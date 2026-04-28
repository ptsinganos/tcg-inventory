# Requirements: Interactive Inventory & Logging

## Scope
- Implement manual card editing from the grid view.
- Create a transaction log viewer.
- Relax regulation field validation.

## Context
- Users currently can only add cards but not edit them manually after creation.
- Transaction logs are generated but not visible in the UI.
- Regulation marks are too restrictive.

## Decisions
- Reuse the `CardForm` component for editing existing cards.
- **Data Integrity:** Manual card modification must NOT allow altering the `in deck` value. This field is read-only in the edit form.
- Add a new "Activity" or "Transactions" route/view in the frontend.
- Update the regulation field to accept any single uppercase letter (D-Z) or be empty.

## User Feedback Integration
- Clicking a card in the grid should open the edit form pre-filled with the card's data.
- The transaction log should be sortable and filterable by type (Card, Deck) and date.
