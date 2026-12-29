<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Lounge Ledger project rules

- Make small, focused changes and do not change anything the user did not ask for.
- Before coding, explain the plan in simple words.
- After coding, explain changed files and why, how the code works in beginner-friendly language, whether each part is frontend, backend, or database, how data flows, how to test it, and what could go wrong and where to investigate.
- Add short comments only where code behavior is not obvious.
- Do not build product features unless the user asks for them.
- Keep using the project's existing Next.js App Router, Tailwind CSS, and Supabase setup unless the user requests a change.
