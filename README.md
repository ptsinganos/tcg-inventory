# TCG Inventory Assistant

An intuitive Pokémon TCG card inventory and deck management platform powered by AI.

## Features
- **Smart Inventory**: Track your cards with regulation marks, types, and quantities.
- **Dynamic Card Types**: Manage your own list of card types (e.g., Supporter, Item, Stadium, Energy, Ace Spec) to support different TCGs.
- **Deck Management**: Create and edit decks with automatic inventory tracking (available vs. in-deck counts).
- **AI Assistant**: Natural language interface to query your inventory and modify decks using a tool-calling LLM.
- **CSV Import**: Quickly initialize your database from standard TCG data exports.
- **Responsive UI**: Modern, fast interface built with React and Vanilla CSS.

## Tech Stack
- **Frontend**: React, TanStack Query, Vite, TypeScript, Vitest.
- **Backend**: Node.js, Express, TypeScript, SQLite (better-sqlite3).
- **AI**: OpenAI-compatible API (vLLM, Ollama, etc.).
- **Containerization**: Docker & Docker Compose.

## Quick Start

### Prerequisites
- Docker and Docker Compose
- An OpenAI-compatible LLM API (optional for core features, required for AI chat)

### Run with Docker
1. Clone the repository.
2. Configure `.env` (see `.env.example`).
3. Start the stack:
   ```bash
   docker-compose up --build
   ```
4. Access the UI at `http://localhost:5173`.

### Development Setup
1. **Backend**:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Implementation: Spec-Driven Development

This project was built using a **Spec-Driven Development (SDD)** methodology. Every feature and architectural change originated from a formal specification before implementation.

### Methodology
1.  **Mission & Roadmap**: Defined the core philosophy and long-term goals in `specs/mission.md` and `specs/roadmap.md`.
2.  **Phase-Based Execution**: The project was divided into logical phases (e.g., Foundation, AI Integration, Reactive Architecture).
3.  **Triple-Spec Workflow**: Each phase includes three critical documents:
    - `requirements.md`: Defines the "what" (functional and non-functional goals).
    - `plan.md`: Outlines the "how" (technical strategy and implementation steps).
    - `validation.md`: Establishes the criteria for success and manual/automated testing protocols.

### Traceability
You can follow the project's evolution by browsing the `specs/` directory, where each folder represents a major milestone in the development lifecycle. This approach ensures that the codebase remains aligned with the original intent and maintains high quality through pre-defined validation criteria.

## Documentation
- [Architecture Overview](docs/architecture.md)
- [Developer Guide](docs/developer-guide.md)

## Testing
Run tests in both directories:
```bash
cd backend && npm test
cd frontend && npm test
```

## License
MIT
