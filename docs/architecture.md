# Architecture Overview: TCG Inventory Assistant

## System Diagram

```mermaid
graph TD
    User[User / Web Browser] <--> Frontend[React Frontend]
    Frontend <--> Backend[Node.js / Express Backend]
    Backend <--> DB[(SQLite Database)]
    Backend <--> LLM[AI Model / vLLM API]
```

## High-Level Components

### Frontend (React + Vite + TypeScript)
- **App.tsx**: Central component managing views and local UI state.
- **State Management (TanStack Query)**: Uses `@tanstack/react-query` for server state management, caching, and synchronization.
- **Hooks**:
  - `useCards`: Uses `useInfiniteQuery` for declarative card inventory fetching, filtering, and infinite scrolling.
  - `useDecks`: Uses `useQuery` and `useMutation` for deck management, ensuring the UI stays in sync with the backend.
- **Components**: Modular UI elements built with Vanilla CSS. Consumes data directly from hooks.
- **Services**: `api.ts` provides a clean interface for all backend communication.

### Backend (Node.js + Express + TypeScript)
- **Express App**: Structured with dedicated route handlers and validation middleware.
- **Services**:
  - `AiService`: Manages chat iterations with the LLM, including tool call handling.
  - `DeckService`: Encapsulates business logic for deck management and inventory tracking.
  - `ToolService`: Maps AI tool calls to specific backend actions.
- **Utils**: `AiParser` handles the complex task of extracting tool calls from LLM responses (supporting XML and raw JSON).
- **Database**: SQLite (via `better-sqlite3`) provides a lightweight, persistent relational store.

### AI Integration
- The system uses a **Tool-Use (Function Calling)** pattern.
- The LLM is prompted with a system message defining the database schema and available tools.
- A custom XML-based tool call format (`<function-call>...`</function-call>`) is used to ensure reliable parsing even with smaller or less instruction-tuned models.

## Data Flow: AI Chat
1. User sends a message via the Chatbox.
2. Backend `AiService` receives the message and attaches the system prompt.
3. LLM responds with either natural language or one or more `<function-call>` blocks.
4. `AiParser` extracts these calls.
5. `ToolService` executes the corresponding logic (e.g., `query_cards` or `add_to_deck`).
6. The results are fed back to the LLM.
7. Steps 3-6 repeat until the LLM provides a final natural language response.
8. The Frontend detects if a "mutation" (data change) occurred and calls `queryClient.invalidateQueries()` to trigger reactive updates across all subscribed components.

## Data Flow: Inventory Management
- Inventory is initialized from CSV files in the `data/` directory during first boot.
- All modifications to card quantities (available vs. in-deck) are wrapped in SQLite transactions to ensure data integrity.
- Every change is logged in the `transaction_logs` table for auditing.
