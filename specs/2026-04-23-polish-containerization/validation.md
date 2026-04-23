# Validation: Polish & Containerization

## Success Criteria

### UI & UX
- [ ] All buttons and links have visible hover and active states.
- [ ] Loading skeletons appear during data fetching.
- [ ] Toast notifications appear upon successful/failed AI commands.
- [ ] Visual layout is consistent across 375px (mobile) and 1440px (desktop) widths.

### Containerization
- [ ] `docker compose build` completes without errors.
- [ ] `docker compose up` starts both frontend and backend services.
- [ ] Frontend successfully communicates with the containerized backend.
- [ ] Docker images are optimized for size (Frontend < 50MB after compression).

### Functional Verification
- [ ] `npm test` passes in both `frontend/` and `backend/` directories.
- [ ] AI Agent still correctly interprets commands in the containerized environment.
- [ ] CSV import utility functions correctly when run inside the backend container.

## Verification Steps
1. Run `docker compose up --build`.
2. Navigate to `http://localhost:3000` (or configured port).
3. Interact with the chatbox to trigger a card quantity change.
4. Verify the UI reflects the change and shows a notification.
5. Check browser console for any failed network requests or styling errors.
