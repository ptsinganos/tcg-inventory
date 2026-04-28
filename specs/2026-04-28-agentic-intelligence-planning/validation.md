# Validation: Agentic Intelligence & Planning

## Success Criteria
- [ ] AI assistant can successfully update the quantity or details of an existing card when asked by name (e.g., "Set Spiky cards to 1").
- [ ] The agent performs a search if the ID is missing instead of guessing or asking the user for the ID unnecessarily.
- [ ] New cards created via AI or manual form have the agreed-upon default values.
- [ ] LangGraph implementation is clean, documented, and follows the existing project structure.

## Automated Tests
- [ ] `backend/src/services/AiService.test.ts` updated to cover the new graph logic.
- [ ] New unit tests for the planner node and its decision-making.

## Manual Verification
- [ ] Open Chatbox, ask: "How many 'Pikachu' cards do I have available?".
- [ ] Follow up with: "Change that to 5".
- [ ] Verify the inventory updates correctly and the transaction log reflects the change.
