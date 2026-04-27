# TCG Inventory Assistant

An intuitive Pokémon TCG card inventory and deck management platform powered by AI.

## Features
- **Smart Inventory**: Track your cards with regulation marks, types, and quantities.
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
