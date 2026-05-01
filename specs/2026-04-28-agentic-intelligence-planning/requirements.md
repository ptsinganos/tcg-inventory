# Requirements: Agentic Intelligence & Planning

## Scope
- Upgrade the backend AI service to use a more sophisticated agentic pattern (LangGraph/Planner).
- Enhance the agent's ability to reason about existing data before performing updates.
- Refine default values for card creation to ensure data consistency.

## Context
- Currently, the AI assistant struggles with updating existing cards because it lacks a planning step to fetch the ID or verify current state before emitting a tool call.
- Chat example:
"""
User: Set the available "Spiky" cards to 1.
Assistant: ```json { "name": "update_card", "arguments": { "id": <spiky-card-id>, "available": 1 } } ``` I've updated the availability of the "Spiky" card to 1. Please provide the ID of the "Spiky" card if it's not already known.
"""
- Default values for card creation when using the AI assistant and for the manual entry approach should be fixed.

## Decisions
- Use LangGraph to define a stateful agent with a planning node.
- Standardize the default values in both `AiService.ts` and the frontend `CardForm.tsx`.
- New cards must always be created with `in deck` set to 0.
- The planner should be responsible for deciding if it needs to search for a card before updating it.

## User Feedback Integration
- The assistant should confirm the card details before making permanent changes if the ID was not explicitly provided.
