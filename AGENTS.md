# Agent guide

This is HospitalManager's separate Next.js frontend. Backend:
../Hopital-Manager. Read its docs/API.md before implementing workflow requests.

- Keep business rules and authentication authority in ASP.NET Core.
- Browser calls only PatientService. No Next.js auth server or IdentityService calls.
- Use src/lib/api.ts and DTOs aligned with camelCase backend responses.
- Keep JWTs in memory; no browser persistent token storage without explicit discussion.
- Use TanStack Query for server state. Clear caches on logout.
- Respect roles; 401 prompts sign-in, 403 explains permission, 409 reloads state.
- List endpoints use POST /resource/search with generic filters and pagination.
- Do not invent counts or fake hospital data.
- Run lint, typecheck and production build after meaningful changes.
- Verify each change locally through its normal entry point. For changes to authenticated UI, start the required services and test the affected flow in a browser with the local API.
- Use the in-app ChatGPT browser for UI verification. Leave the user's other browsers alone.
- Reuse the shared components in src/components/ui for tables, form controls, feedback, and dialogs.
- Stop any dev servers you start.
- Do not commit/push or change the backend unless requested/required by the task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

Product language is Persian (fa), RTL. Use self-hosted Vazirmatn, Persian role/status labels, Persian digits and Jalali display dates. Keep API keys, role identifiers, enum values, and ISO dates unchanged on the wire. Email/password stay LTR. Normalize Persian/Arabic digits in national-code searches.
