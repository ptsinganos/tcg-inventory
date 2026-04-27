# Validation: Reactive Data Architecture

## Automated Tests
- [ ] Unit tests for `useCards` hook (mocking TanStack Query).
- [ ] Unit tests for `useDecks` hook.
- [ ] Integration test: Verify `Chatbox` mutation triggers cache invalidation.

## Manual Verification
- [ ] **AI Mutation Sync:** Ask the AI to add a card to a deck. Verify the Deck Editor *and* Inventory count update immediately without manual page refresh.
- [ ] **Deck Creation:** Create a deck via the UI. Verify it appears in the list instantly.
- [ ] **Loading States:** Verify smooth transition between loading and data states (no multiple flickering spinners).
- [ ] **Error Handling:** Simulate a failed API call and verify the UI shows an appropriate error message and potentially retries.

## Definition of Done
- All manual data-fetching logic (`useEffect`) is replaced by `useQuery`/`useMutation`.
- `App.tsx` no longer contains manual re-fetch orchestration logic (`refreshCards`, etc.).
- AI mutations reliably update the UI via cache invalidation.
- No regressions in core functionality (filtering, deck editing, CSV import).
