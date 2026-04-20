# Validation: Foundation & Core UI

## Success Criteria
- [ ] Both `frontend/` and `backend/` directories are initialized and can run basic "Hello World" scripts.
- [ ] The UI shell is visible in the browser with functional (even if static) Navbar and Sidebar.
- [ ] The SQLite database is created and the `cards`, `decks`, and `inventory` tables exist.
- [ ] Running the CSV import utility successfully populates the `cards` table without errors.
- [ ] Backend API endpoints can retrieve data from the SQLite database.

## Testing Strategy
1. **Manual UI Check:** Verify the layout across different screen sizes (responsive design).
2. **Import Verification:** Run the import utility with a sample CSV and query the database to ensure data integrity.
3. **API Integration Test:** Use a tool like Postman or curl to verify that the backend returns the expected data from the database.
