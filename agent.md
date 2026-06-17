# Smart Pantry Development Instructions

## Project goal

Build a simple single-user mobile application that accepts pantry
ingredients, finds a matching recipe, displays the result, and allows
the recipe to be saved.

## Current scope

Implement only:

- Pantry ingredient input
- Recipe matching from a local JSON dataset
- Recipe result display
- Save recipes to SQLite
- View and delete saved recipes

Do not implement:

- Login or registration
- Community feed
- Social features
- ChromaDB
- Ollama or another LLM
- Cloud deployment
- Barcode scanning
- Notifications

## Technology

- Mobile: Expo, React Native and TypeScript
- Backend: FastAPI and Python
- Database: SQLite
- Recipe dataset: local JSON

## Development rules

- Complete one small feature at a time.
- Do not rewrite unrelated files.
- Do not add packages unless necessary.
- Explain newly added dependencies.
- Use clear names and beginner-friendly code.
- Validate API input.
- Handle errors visibly.
- Run available checks after making changes.
- Do not delete files without approval.
- Do not change the chosen technology stack.