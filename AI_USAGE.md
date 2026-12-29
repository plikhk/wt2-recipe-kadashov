## AI Assistance

During Assignment 3 (A3), I used Gemini as a pair-programming and debugging assistant:
- **Database design & setup:** verified the PostgreSQL 18 setup on Windows (`psql` alias, database creation) and reviewed the relational schema (`recipes`, `ingredients`, `tags`, `recipe_tags`) and idempotent `seed.sql`.
- **Architecture & error handling:** consulted on configuring `db/pool.js`, graceful shutdown (`SIGINT`/`SIGTERM`) in `server.js`, and mapping PostgreSQL error codes (`23505`, `23503`, `23514`, `22P02`) to HTTP statuses in `middlewares/error-handler.js`.
- **Verification & refactoring:** cross-checked method names and field mapping (`camelCase` vs `snake_case`) between `services/recipes.service.js` and `models/recipes.repository.js` and reviewed smoke-test steps for CRUD endpoints.

All implementation, configuration, testing, and Git commits were performed and verified locally by me.