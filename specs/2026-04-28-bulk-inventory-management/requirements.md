# Requirements: Bulk Inventory Management

## Scope
- Implement a feature to replace the entire inventory and deck database from CSV files.
- Ensure dependency-aware import logic (cards first, then decks).

## Context
- Users currently have no way to "reset" or bulk-upload their collection if they have an existing spreadsheet.
- Determine order of import and card-deck associations.

## Decisions
- Add a "Maintenance" or "Settings" section for bulk operations.
- The import logic must calculate initial `available` and `inDeck` counts based on the CSV data.
- Support multiple CSV files (similar to the initial data import).

## User Feedback Integration
- Provide a clear warning that this operation replaces existing data.
- Show a progress indicator during the import process.
