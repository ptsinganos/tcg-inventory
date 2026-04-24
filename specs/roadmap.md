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

## Phase 5: Refactoring & Documentation [IN PROGRESS]
- **Refactoring & Code Quality:**
    - Consolidate duplicated logic and error handling patterns.
    - Replace magic values with constants/enums.
    - Enhance type safety and simplify complex logic.
    - Align with Vite/React best practices.
- **Project Documentation:**
    - Detailed architectural overview and "how it works" guide.
    - Extension guide for future features.
    - Technical documentation tailored for Junior/Senior engineers.
