# Plan: AI Integration & Chatbox

## 1. API Setup
- [ ] Configure backend to communicate with the vLLM server.
- [ ] Implement the custom tool parser for Qwen (XML-based tool calling).
- [ ] Set up the internal API endpoint for the chatbox.

## 2. Frontend UI
- [ ] Create a `Chatbox` component as an expandable drawer or sidebar.
- [ ] Implement chat history display with message bubbles and user/AI differentiation.
- [ ] Add a "Clear History" button to reset context.
- [ ] Integrate into the existing `Layout` component to ensure it is persistent across the application.
- [ ] Add visual cues (e.g., animations, status indicators) for when the AI is processing.

## 3. Agent Logic
- [ ] Develop the prompt engineering for the agent to understand the DB schema.
- [ ] Implement the NL-to-SQL translation logic.
- [ ] Integrate with existing `DeckService` and `TransactionService` for data modifications.
- [ ] Ensure safe execution of generated SQL/commands.
