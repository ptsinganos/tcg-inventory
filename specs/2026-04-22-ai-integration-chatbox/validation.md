# Validation: AI Integration & Chatbox

## 1. Agent Logic Tests
- [ ] Unit tests for the Qwen tool parser to ensure correct XML parsing.
- [ ] Create a set of test pairs (Natural Language -> Expected SQL/Action) to verify agent accuracy.
- [ ] Verify that the agent correctly identifies when it cannot fulfill a request.

## 2. UI/UX Verification
- [ ] Confirm chat history persists during the session but can be cleared.
- [ ] Ensure the chatbox is responsive and visually consistent with the existing UI.
- [ ] Verify loading states and error handling for LLM API calls.

## 3. Integration Tests
- [ ] End-to-end flow: User command -> Agent processing -> Database update -> UI reflection.
- [ ] Ensure transaction logs are correctly updated for AI-driven modifications.
