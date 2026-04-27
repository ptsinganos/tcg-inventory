# Requirements: Reactive Data Architecture

## Scope
The goal of this phase is to move from a manual, imperative data-fetching model to a declarative, reactive architecture using TanStack Query (React Query). This will resolve state synchronization issues between the AI Assistant and the main UI components.

## Decision Log
- **Library:** TanStack Query (React Query) - Chosen for its robust caching, automatic re-fetching capabilities, and widespread adoption.
- **Scope:** Server State Only (API) - We will focus on refactoring API-driven data (cards, decks) while leaving local UI state (modals, active views) in standard React state for now.
- **AI Sync Strategy:** Global Invalidation - On any AI-driven mutation, the entire `tcg-data` query key (or all keys) will be invalidated to ensure consistency without complex parsing logic.

## Context
Current manual state management leads to:
- Fragmented re-fetches (e.g., `App.tsx` calling 3-4 refresh functions).
- UI "stutter" during sequential network requests.
- Risk of stale data in the Deck Editor when the Inventory changes.

## User Requirements
- The UI must automatically update whenever the AI Assistant performs a mutation.
- Loading states should be handled consistently across the application.
- Error handling for API calls should be centralized and leverage TanStack Query's retry/error mechanisms.
