# Plan: AI Integration & Chatbox

## 1. API Setup
- [x] Configure backend to communicate with the vLLM server.
- [x] Implement the custom tool parser for Qwen (XML-based tool calling).
- [x] Set up the internal API endpoint for the chatbox.

## 2. Frontend UI
- [x] Create a `Chatbox` component as an expandable drawer or sidebar.
- [x] Implement chat history display with message bubbles and user/AI differentiation.
- [x] Add a "Clear History" button to reset context.
- [x] Integrate into the existing `Layout` component to ensure it is persistent across the application.
- [x] Add visual cues (e.g., animations, status indicators) for when the AI is processing.

## 3. Agent Logic
- [x] Develop the prompt engineering for the agent to understand the DB schema.
- [x] Implement the NL-to-SQL translation logic.
- [x] Integrate with existing `DeckService` and `TransactionService` for data modifications.
- [x] Ensure safe execution of generated SQL/commands.
