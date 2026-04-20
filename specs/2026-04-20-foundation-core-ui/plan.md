# Implementation Plan: Foundation & Core UI

## 1. Project Initialization
1. Create `frontend/` and `backend/` directories.
2. Initialize React (TypeScript) in the `frontend/` folder.
3. Initialize Node.js (Express/TypeScript) in the `backend/` folder.
4. Set up Vitest in both `frontend/` and `backend/` for unit testing.
5. Set up a shared root-level configuration for linting and formatting.

## 2. UI Shell Implementation
1. Create a `Layout` component in the frontend.
2. Implement a `Navbar` for global navigation.
3. Implement a `Sidebar` for context-specific actions (e.g., Inventory, Decks).
4. Define a `MainContent` area for feature views.
5. Apply base styling using Vanilla CSS.

## 3. Core Data Models & Database Setup
1. Define TypeScript interfaces for `Card`, `Deck`, and `InventoryItem`.
2. Initialize the SQLite database in the backend.
3. Create database schemas for the core entities.
4. Implement basic CRUD operations in the backend.

## 4. CSV Import Utility
1. Create a CLI or backend utility to parse CSV files.
2. Map CSV fields to the `Card` data model.
3. Implement logic to insert parsed data into the SQLite database.
4. Add basic error handling and logging for the import process.
