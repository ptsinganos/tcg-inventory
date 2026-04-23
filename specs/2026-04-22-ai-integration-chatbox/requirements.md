# Requirements: AI Integration & Chatbox

## Scope
Integrate a local LLM to provide a natural language interface for managing the TCG inventory and decks.

## Decisions & Context
- **Model:** `Qwen/Qwen2.5-Coder-7B-Instruct-GPTQ-Int4` served via vLLM.
- **Tool Parsing:** A custom tool parser is implemented to handle Qwen's `<function-call>` format.
    - **Robustness:** The parser extracts JSON from within `<function-call>...</function-call>` tags.
    - **Heuristic Fixes:** Includes a fallback mechanism to fix common LLM JSON issues (e.g., single quotes, unquoted keys) before parsing.
    - **Integration:** Automatically populates the `tool_calls` field in the message object if XML tags are detected in the content.
- **Core Functionality:**
    - Support for basic CRUD (Create, Read, Update, Delete) operations on the database.
    - Ability to convert natural language queries into valid SQL.
- **UI/UX:**
    - Chatbox component in the frontend.
    - Display of chat history.
    - A "Clear History" button to reset the conversation context.

## User Context
- The system should allow users to ask questions like "How many Charizards do I have?" or "Add 2 Pikachu to my Lightning deck."
- The agent logic will bridge the gap between NL and the existing database/service layers.
