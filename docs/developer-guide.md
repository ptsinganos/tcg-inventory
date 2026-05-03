# Developer Guide: Extending TCG Inventory Assistant

This guide provides technical details for engineers looking to maintain or extend the platform.

## Engineering Standards

### TypeScript & Type Safety
- Always define shared types in `shared/types.ts`.
- Avoid using `any`. If a type is unknown or complex, prefer `unknown` or define a specific interface.
- Use `zod` or similar for runtime validation if adding new complex API endpoints.

### Backend Patterns
- **Service Layer**: Keep business logic in services (e.g., `DeckService`). Controllers/Routes should only handle request/response orchestration.
- **Database Transactions**: Any operation modifying multiple tables or rows (e.g., moving a card to a deck) MUST use `db.transaction()`.
- **Constants**: Use `backend/src/config.ts` for all configuration and environment variables.

### Frontend Patterns
- **Server State (TanStack Query)**: Use `useQuery` for data fetching and `useMutation` for data modifications. Always invalidate relevant queries on success to maintain UI consistency.
- **Custom Hooks**: Encapsulate TanStack Query logic in hooks (e.g., `useCards`, `useDecks`). Avoid manual `useEffect` for data fetching.
- **CSS**: Use BEM-like naming conventions for Vanilla CSS to avoid global namespace collisions.
- **Components**: Prefer functional components and ensure they are focused on a single responsibility.

## How to Add a New AI Tool

1. **Define the Tool**: Add the tool definition (JSON schema) to `backend/src/services/toolDefinitions.ts`.
2. **Implement Logic**: Add a corresponding case in the `switch` statement within `backend/src/services/ToolService.ts`.
3. **Update System Prompt**: If the tool requires specific context, update the system prompt in `backend/src/services/AiService.ts`.
4. **Validation**: Add a unit test in `backend/src/services/AiService.int.test.ts` (if available) or create a new test to verify the LLM correctly identifies and uses the tool.

## How to Add a New Database Table

1. **Update Schema**: Add the `CREATE TABLE` statement to `backend/src/db/database.ts`.
2. **Initialize**: The `initDb()` function will automatically apply the new schema if it doesn't exist.
3. **Service/Route**: Create a new service and route file to expose the data.
4. **AI Context**: Update the database schema description in `AiService.ts` so the AI is aware of the new table.

## Running Tests

### Backend
```bash
cd backend
npm test
```

### Frontend
```bash
cd frontend
npm test
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend server port | `3001` |
| `LLM_API_URL` | URL for the OpenAI-compatible LLM API | `http://localhost:8000/v1` |
| `LLM_API_KEY` | API Key for the LLM API | `no-key` |
| `MODEL_NAME` | Name of the model to use for AI chat | `qwen2.5-7b-instruct` |

### LLM Provider Examples

The assistant works with any OpenAI-compatible API. Here are common configurations:

**OpenAI (ChatGPT)**
```env
LLM_API_URL=https://api.openai.com/v1
LLM_API_KEY=sk-your-openai-key
MODEL_NAME=gpt-4o
```

**Gemini (via Google AI)**
```env
LLM_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/
LLM_API_KEY=your-gemini-api-key
MODEL_NAME=gemini-1.5-flash
```

**Ollama (Local)**
```env
LLM_API_URL=http://localhost:11434/v1
LLM_API_KEY=ollama
MODEL_NAME=qwen2.5-coder:7b
```

**vLLM (Local/Self-hosted)**
```env
LLM_API_URL=http://localhost:8000/v1
LLM_API_KEY=no-key
MODEL_NAME=Qwen/Qwen2.5-Coder-7B-Instruct
```

## Troubleshooting LLM Issues
If the AI is failing to call tools:
1. Check the backend logs for `[AiService] Iteration...` messages.
2. Verify the `AiParser` logs. It will show what it received from the LLM and what it failed to parse.
3. Use the `LLM_API_URL` and `MODEL_NAME` environment variables to test with different models if necessary.
4. Ensure the system prompt clearly defines the XML format requirements.
