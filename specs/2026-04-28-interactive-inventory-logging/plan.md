# Plan: Interactive Inventory & Logging

## Task Group 1: Manual Card Editing
1. Update `CardGrid.tsx` and `CardForm.tsx` to support an "Edit" mode.
2. Ensure the `inDeck` field is rendered as read-only or hidden in the manual edit form.
3. Add a `PUT /api/cards/:id` endpoint in the backend if not already present, ensuring it ignores any attempts to manually change `inDeck`.
4. Wire up the "Update" mutation using TanStack Query to ensure cache invalidation.

## Task Group 2: Transaction Log Viewer
1. Create a new `TransactionService.ts` method to fetch logs (paginated).
2. Add a `GET /api/transactions` endpoint.
3. Build a `TransactionList` component and a new route `/transactions`.
4. Add a link to the new view in the sidebar/navbar.

## Task Group 3: Regulation Validation
1. Update the frontend `CardForm` validation logic for the regulation field.
2. Update the backend validation middleware (if applicable) to match.
3. Test with various regulation marks (e.g., 'F', 'G', empty).

## Task Group 4: UI/UX Polish
1. Add toast notifications for successful updates.
2. Ensure the transaction log view follows the project's aesthetic (Vanilla CSS).
