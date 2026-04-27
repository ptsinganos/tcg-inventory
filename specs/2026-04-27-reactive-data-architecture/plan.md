# Plan: Reactive Data Architecture

## 1. Setup & Infrastructure
1.  Install `@tanstack/react-query` and `@tanstack/react-query-devtools` in the frontend.
2.  Initialize the `QueryClient` in `main.tsx`.
3.  Wrap the `App` component with `QueryClientProvider`.

## 2. Refactor Core Hooks
1.  **useCards:** Refactor to use `useQuery`.
    - Implement infinite loading/pagination using `useInfiniteQuery` if appropriate, or stay with standard `useQuery` for simpler refactoring.
    - Key: `['cards', filters, page]`.
2.  **useDecks:** Refactor to use `useQuery`.
    - Key: `['decks']` for the list.
    - Key: `['decks', id]` for individual deck details.
3.  **Mutations:** Implement `useMutation` for:
    - Creating decks.
    - Adding/Removing cards from decks.
    - Inventory updates (AI-driven).

## 3. Component Integration
1.  Update `CardGrid` and `DeckList` to consume data from the new hooks.
2.  Update `DeckEditor` to use the cached deck details.
3.  Simplify `App.tsx` by removing manual refresh orchestration.

## 4. AI Assistant Synchronization
1.  Update `Chatbox.tsx` to use `useQueryClient`.
2.  On `mutationOccurred`, call `queryClient.invalidateQueries()`.
3.  Ensure toasts and feedback are still triggered correctly.

## 5. Cleanup & Testing
1.  Remove old `useEffect` based fetching logic.
2.  Validate that all data-modifying actions trigger the expected UI updates.
3.  Verify error handling and retry logic.
