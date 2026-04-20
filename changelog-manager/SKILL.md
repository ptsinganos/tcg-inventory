---
name: changelog-manager
description: Manage and update the project's CHANGELOG.md based on git commit history. Use this skill manually before merging to ensure all changes are documented under their respective dates.
---

# Changelog Manager

This skill helps you maintain a professional and consistent `CHANGELOG.md` in the project root by automatically extracting and formatting your git commit history.

## Workflow

1.  **Generate/Update**: Run the `scripts/generate_changelog.cjs` script to (re)generate the `CHANGELOG.md` from the current git history.
2.  **Manual Review**: Always review the generated `CHANGELOG.md` to ensure commit messages are clear and well-formatted. You may want to manually edit the file to group changes (e.g., Features, Fixes) or remove minor/internal commits.

## Resources

- **`scripts/generate_changelog.cjs`**: The primary script for updating the `CHANGELOG.md`.

## Execution

To update the `CHANGELOG.md`, execute:

```bash
node <path-to-skill>/scripts/generate_changelog.cjs
```

This will:
-   Fetch all git commits with their dates and subjects.
-   Group commits by date in descending order.
-   Write or overwrite the `CHANGELOG.md` in the root of the repository.
