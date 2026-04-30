# Plan: Agentic Intelligence & Planning [COMPLETE]

## Task Group 1: Infrastructure & LangGraph Setup [COMPLETE]
1. Install LangGraph dependencies in the backend.
2. Define the basic graph structure (Planner -> Tool Executor -> Final Response).
3. Create a state schema for the agent (messages, plan, tool outputs).

## Task Group 2: Intelligence Upgrade [COMPLETE]
1. Implement the 'Planner' node: analyze user intent and check if enough information (like card IDs) is available.
2. Add a 'Search' tool capability that the planner can invoke if information is missing.
3. Update `AiService.ts` to use the new LangGraph execution flow.

## Task Group 3: Default Value Refinement [COMPLETE]
1. Identify all places where new cards are instantiated (Backend `AiService.ts`, Frontend `CardForm.tsx`).
2. Update default values for fields like `regulation`, `supertype`, `rarity` to be more sensible for TCG standards.
3. Explicitly set `inDeck` to 0 for all new card creations.
4. Ensure the AI is instructed on these defaults via its system prompt.

## Task Group 4: Verification & Iteration [COMPLETE]
1. Unit tests for the new graph logic.
2. Integration tests for the "Update card" flow via AI.
3. Manual verification of the chat experience.
