# UI progress · Rescue Link

- Module: Super Admin.
- Workflow: UX-UI-workflow Phase 3 · Implementation and verification.
- Brief: working from the product context and tokens supplied in chat; no repository `design-brief.md` exists.
- Canvas: unavailable; visual-only HTML boards are the workflow fallback.
- Directions: [A · Calm Command](./designs/super-admin/round-1/a-calm-command.html), [B · Quiet Ledger](./designs/super-admin/round-1/b-quiet-ledger.html), [C · Signal Rail](./designs/super-admin/round-1/c-signal-rail.html).
- Pick: A · Calm Command. Reason: best fit for the inspiration, visible route labels, and role reuse with only existing navigation items changing.
- Locked system: [design system](./designs/super-admin/design-system.md) and [tokens](./designs/super-admin/design-tokens.css).
- Pick UI guidance: installed at [.agents/skills/pick-ui-library/SKILL.md](./.agents/skills/pick-ui-library/SKILL.md); Sonner replaces the hand-built toast recommendation. See the component map in the design system.
- Status: implemented for the Super Admin module. Foundations, role-agnostic shell, public/auth pages, dashboard, Health Partner management, approvals, users, and activity views have been restyled; business logic and data flows were preserved.
- Verification: TypeScript check and production build pass; redesigned-file lint passes with existing Fast Refresh warnings. Full lint remains blocked by an unrelated unused type in `src/pages/dispatch/NewEmergencyCasePage.tsx`.
- Scope: Health Partner and Paramedic page content was not redesigned; their routes can reuse the shared shell and tokens.
- Out-of-scope logic list: Super Admin activity unread badge, immediate role change, immediate confirmation-dialog close.
