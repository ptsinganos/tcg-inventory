# Validation: Interactive Inventory & Logging

## Success Criteria
- [ ] Users can click a card and successfully change its name, quantity, or other attributes.
- [ ] The "Activity" view shows a chronological list of changes.
- [ ] Regulation marks like 'H' or 'Z' are accepted by the form.
- [ ] UI is responsive and provides clear feedback (Toasts).

## Automated Tests
- [ ] Frontend tests for `CardForm` editing mode.
- [ ] Backend tests for the new transaction retrieval endpoint.

## Manual Verification
- [ ] Edit a card's quantity from the grid; check if the change persists.
- [ ] Navigate to `/transactions` and verify the edit is logged.
- [ ] Add a new card with regulation mark 'S' and verify it saves.
