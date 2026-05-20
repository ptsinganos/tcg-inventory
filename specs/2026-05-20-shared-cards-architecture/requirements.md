# Requirements: Shared Cards Architecture

## Context
The current implementation treats cards as physical objects that are moved between an "available" pool and specific decks. This "physical locking" prevents the same card from being represented in multiple deck lists unless the user owns enough physical copies for all of them simultaneously. In modern TCG management, it is more useful to manage a "Collection Pool" and separate "Deck Requirements."

## Scope
- Transition the database schema from a "Physical Transfer" model to a "Pool vs. Requirement" model.
- Enable users to add any card to any deck regardless of current inventory levels (within game rules like Max 4).
- Provide visual feedback on card sufficiency across the entire collection.

## Functional Requirements
1. **Decoupled Assignment:** Adding a card to a deck list does not decrease the `total_owned` count in the inventory.
2. **Sufficiency Calculation:** The system must calculate three values for every card:
   - `Total Owned`: Total physical copies in the collection.
   - `Maximum Needed`: The highest quantity of this card required by any single deck (determines if the user can build *any* of their decks).
   - `Cumulative Needed`: The total quantity required to build *all* decks simultaneously.
3. **Warning System:**
   - **Status: OK**: `Total Owned >= Cumulative Needed`.
   - **Status: Shared**: `Maximum Needed <= Total Owned < Cumulative Needed`. (Indicates staples that must be moved between decks).
   - **Status: Missing**: `Total Owned < Maximum Needed`. (Indicates the user cannot even build their primary deck using this card).
4. **Game Rule Enforcement:** Still enforce the "Max 4 copies per deck" rule during deck editing.

## Technical Decisions
- **Schema Migration:** Rename `available` to `total_owned` and remove `inDeck`.
- **Database Triggers/Views:** Potentially use a SQL view to calculate `usage_counts` to keep queries efficient.
- **Service Layer:** Refactor `DeckService` to remove the transactional lock between `cards` and `deck_cards`.

## Constraints
- Must maintain data integrity for existing users (Migration required).
- Must not break the AI Agent's ability to manage decks.
