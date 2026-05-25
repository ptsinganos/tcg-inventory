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
  - `AiService`: Entry point for chat requests, ensures system prompt consistency.
  - `AgentService`: Implements a **LangGraph** workflow (Planner-Executor-Responder) for agentic reasoning.
  - `DeckService`: Encapsulates business logic for deck management and inventory tracking.
  - `ToolService`: Maps AI tool calls to specific backend actions.
- **Utils**: `AiParser` handles the extraction of tool calls from LLM responses, providing a standardized output that matches LangChain's expectations.
- **Database**: SQLite (via `better-sqlite3`) provides a lightweight, persistent relational store.

### AI Integration
- The system uses a **Planning Agent** pattern implemented via LangGraph.
- **Workflow nodes**:
    - **Planner**: Decides if tools are needed or if a response can be generated. Enforces loop detection.
    - **Executor**: Runs multiple tool calls in parallel or sequence.
    - **Responder**: Synthesizes the final natural language answer.
- **Tool call format**: Supports both XML (`<function-call>`) and raw JSON, standardized into a flat `{ name, args }` structure for consistency with the LangChain ecosystem.

## Data Flow: AI Chat
1. User sends a message via the Chatbox.
2. `AiService` prepares the message history and delegates to `AgentService`.
3. The **Planner** node invokes the LLM. If the LLM requests actions, `AiParser` converts the response into a structured list of tool calls.
4. The **Executor** node runs the tools via `ToolService`.
5. The **Planner** node is invoked again with the tool results to decide if further steps are necessary.
6. Once the task is complete, the **Responder** node generates the final message.
7. The Frontend detects if a "mutation" occurred and calls `queryClient.invalidateQueries()` to trigger reactive updates.

## Testing Strategy
- **Unit Tests**: Logic validation for `AiParser`, `DeckService`, and individual tool implementations.
- **Agent Integration Tests**: `AiAssistant.test.ts` uses an in-memory database and mocked LLM responses to verify the entire Planner-Executor loop for all CRUD operations.
- **LLM Integration Tests**: `AiService.int.test.ts` verifies connectivity and basic reasoning with the live Qwen 2.5 model.

## Data Flow: Inventory Management
- Inventory is initialized from CSV files in the `data/` directory during first boot.
- All modifications to card quantities (available vs. in-deck) are wrapped in SQLite transactions to ensure data integrity.
- Every change is logged in the `transaction_logs` table for auditing.

## Data Integrity & Persistence
- The system employs an event-sourced-inspired pattern for inventory management.
- **Initial State**: Bulk data ingestion is supported via CSV imports, serving as the system's baseline.
- **Transaction Logging**: All subsequent state changes (additions, removals, movements) are recorded in an immutable-style transaction log.
- **Audit & Recovery**: The current inventory state is a derivative of the initial baseline plus the aggregate of all recorded transactions. This allows for full data reconstruction, ensuring auditability and providing a robust recovery mechanism if the primary inventory store becomes desynchronized.
- **Interoperability**: The inventory state can be exported to CSV format, facilitating external analysis and system backups. A full backup includes 4 CSV files: Inventory, Decks, Card Mappings, and Card Types.
