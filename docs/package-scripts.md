# Project Scripts vs. Standard Vite

This project uses a monorepo-style architecture to manage both a frontend and a backend. This leads to several differences in how `package.json` scripts are structured compared to a standalone Vite project.

## 1. Root Orchestration (The "Command Center")

The root `package.json` acts as an orchestrator. It uses the `concurrently` package to manage multiple processes at once.

- **`npm run dev`**: Runs both the frontend and backend development servers simultaneously. A standard Vite project would only run `vite`.
- **`npm run build`**: Sequentially builds both the frontend and backend.
- **`npm run install:all`**: A custom utility to install dependencies across the entire project structure (`root`, `frontend`, and `backend`) in one command.

## 2. Frontend (The Vite Layer)

The `frontend/package.json` contains standard Vite scripts, but they are often triggered by the root orchestrator.

- **`dev`**: Runs the `vite` development server.
- **`build`**: Runs `tsc -b` (TypeScript project references build) followed by `vite build`. This ensures that the frontend is type-checked before the production bundle is created.
- **`preview`**: Runs `vite preview` to test the production build locally.

## 3. Backend (The Node.js Layer)

The `backend/package.json` is a standard Node.js/TypeScript setup and does not use Vite.

- **`dev`**: Uses `tsx watch` to run the server with hot-reloading on file changes.
- **`build`**: Uses `tsc` (TypeScript Compiler) to transpile the code into the `dist` directory.
- **`start`**: Runs the compiled JavaScript from the `dist` folder using standard `node`.
- **`import-csv`**: A backend-specific utility script for manual data imports.

## Summary of Key Differences

| Feature | Solely Vite Project | This Project |
| :--- | :--- | :--- |
| **Scope** | Frontend only | Full-stack (Frontend + Backend) |
| **Development** | `vite` | `concurrently` (runs Vite + Backend) |
| **Build Process** | Static site generation | Static site + Server-side compilation |
| **Dependency Management** | Single `package.json` | Multiple (Root, Frontend, Backend) |
| **Testing** | Usually Vitest for UI | Vitest for both UI and API/Services |
