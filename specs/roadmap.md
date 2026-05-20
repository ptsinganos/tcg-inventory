# Roadmap: TCGInventory

## Phase 1: Foundation & Core UI [COMPLETE]
- Project structure setup (Frontend/Backend).
- Basic Responsive UI shell with Vanilla CSS.
- Unit testing setup with Vitest.
- CSV import utility for database initialization.
- Core data models (Cards, Decks, Inventory).

## Phase 2: Inventory & Deck Management [COMPLETE]
- Card listing and filtering.
- Deck creation and editing.
- Logic for assigning cards to decks (tracking available vs used quantities).
- Transaction logging system.

## Phase 3: AI Integration & Chatbox [COMPLETE]
- Backend integration with LLM API.
- Frontend chatbox component.
- Agent logic to interpret user commands for modifying data.

## Phase 4: Polish & Containerization [COMPLETE]
- Final visual polish and interactive feedback.
- Docker configuration for the entire stack.
- Comprehensive testing and validation.

## Phase 5: Refactoring & Documentation [COMPLETE]
- **Refactoring & Code Quality:**
    - Consolidate duplicated logic and error handling patterns.
    - Replace magic values with constants/enums.
    - Enhance type safety and simplify complex logic.
    - Align with Vite/React best practices.
- **Project Documentation:**
    - Detailed architectural overview and "how it works" guide.
    - Extension guide for future features.
    - Technical documentation tailored for Junior/Senior engineers.

## Phase 6: Reactive Data Architecture [COMPLETE]
- **Transition to TanStack Query:**
    - Replace manual `useState`/`useEffect` fetching with `useQuery`.
    - Implement `useMutation` for data-modifying actions.
- **Centralized Cache Management:**
    - Global query client configuration.
    - Simplified hook structure.
- **AI Sync Optimization:**
    - Reactive UI updates triggered by AI mutations via cache invalidation.

## Phase 7: Agentic Intelligence & Planning [COMPLETE]
- **LangGraph Integration:**
    - Upgrade AI agent with a planning-based architecture for multi-step tasks.
    - Improve reliability of card updates and complex inventory queries.
- **Refined Default Values:**
    - Standardize and optimize default values for card creation across AI and manual entry.
- **Comprehensive Verification:**
    - Implementation of an automated test suite for the AI assistant covering all CRUD operations.
    - Alignment of tool-calling structures with LangChain standards.

## Phase 8: Interactive Inventory & Logging [COMPLETE]
- **Grid-based Manual Editing:**
    - Allow users to click on cards in the grid to edit their details directly.
- **Transaction Log Viewer:**
    - Dedicated UI for viewing and filtering the history of all inventory/deck changes.
- **Regulation Field Validation:**
    - Support for flexible regulation marks (D-Z, empty) in card forms.

## Phase 9: Bulk Inventory Management [COMPLETE]
- **CSV Bulk Import/Replace:**
    - Functionality to replace or update the entire inventory database from CSV files.
- **Dependency-aware Import Logic:**
    - Logic to handle card availability and deck assignments correctly during bulk imports.

## Phase 10: Shared Cards Architecture [IN PROGRESS]
- **Schema Migration:**
    - Move from physical locking to a "Deck List vs. Inventory Pool" model.
    - Decouple card ownership from deck assignment.
- **Inventory Pool Logic:**
    - Calculate and display card sufficiency (Owned vs. Needed across all decks).
    - Implement "Sharing Required" status for staples.
- **Service Refactoring:**
    - Update `DeckService` to handle non-destructive card assignment.
- **UI Enhancements:**
    - Visual indicators for missing or shared cards in deck views.
