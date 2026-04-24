# Plan: Polish & Containerization

## 1. UI Refinement & Interactive Feedback
1.1. Audit all components for consistent spacing and typography.
1.2. Implement loading skeleton components for the `CardGrid`.
1.3. Add micro-interactions (hover, active, focus) to all interactive elements.
1.4. Integrate a toast notification system for AI-triggered changes and form submissions.

## 2. Backend Containerization & Persistence
2.1. Create `.dockerignore` for the `backend/` directory.
2.2. Create `backend/Dockerfile` using `node:20-alpine`.
2.3. Correct the database volume mount path in `docker-compose.yml` to match the backend's expected path (`/app/backend/inventory.db`).
2.4. Verify that the database persists across container restarts.

## 3. Frontend Containerization
3.1. Create `.dockerignore` for the `frontend/` directory.
3.2. Create `frontend/Dockerfile` using multi-stage builds (Build: `node:20-alpine`, Serve: `nginx:alpine`).
3.3. Update Vite configuration for containerized environments if necessary.

## 4. Orchestration & Environment
4.1. Create a root `docker-compose.yml` to link frontend and backend.
4.2. Configure environment variables for API endpoints.
4.3. Test the full stack setup using `docker compose up`.

## 5. AI Assistant & Production Debugging
5.1. Investigate the discrepancy in AI tool call extraction between dev and production (Docker).
5.2. Ensure `MODEL_NAME` and other AI-related environment variables are correctly propagated to the backend container.
5.3. Enhance logging in `AiService.ts` to debug tool call parsing in the containerized environment.
5.4. Verify AI functionality using `npm run preview` equivalent in Docker.

## 6. Comprehensive Functional Testing
6.1. Expand Vitest coverage for components with new interactions.
6.2. Ensure the AI agent interaction flow is fully tested within the containerized environment.
6.3. Final verification of responsive design on mobile/desktop views.
