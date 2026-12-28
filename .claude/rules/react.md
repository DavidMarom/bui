---
paths:
  - "src/**/*.{ts,tsx}"
---

- Components are Server Components by default. Put `"use client"` on the smallest leaf that needs state, effects or browser APIs.
- Keep secrets and database access in server-only modules.
- Validate input inside every Server Action and Route Handler, and check authorization there too: both are public endpoints.
