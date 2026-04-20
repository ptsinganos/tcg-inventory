# Requirements: Foundation & Core UI

## Scope
- Initialize the project structure for both frontend and backend.
- Implement a basic UI shell with a classic layout using Vanilla CSS, ensuring it is fully responsive across mobile, tablet, and desktop devices.
- Develop a CSV import utility to populate the database.
- Define and implement core data models for Cards, Decks, and Inventory.

## Decisions
- **Project Structure:** Monorepo layout with separate `frontend/` and `backend/` directories.
- **UI Layout:** Classic layout consisting of a Navbar, Sidebar, and Main Content area, using media queries for responsiveness.
- **Database:** SQLite for local development and simplicity during the initial phase.
- **Testing:** Vitest for validation and unit testing across both frontend and backend.
- **Styling:** Vanilla CSS to ensure customizability and high fidelity as per the tech stack.

## Context
This phase establishes the foundational architecture of the TCGInventory platform, enabling subsequent features like deck management and AI integration. It aligns with the mission to provide an intuitive management tool for TCG enthusiasts.
