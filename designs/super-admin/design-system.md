# Rescue Link · Locked design system

**Direction:** A · Calm Command  
**Status:** Selected, locked, and implemented for the Super Admin module. The shared shell and tokens are ready for Health Partner and Paramedic reuse, changing only role navigation items.

## Principles

- Calm, precise, and operational; keep the near-black navigation and lime active state from [`INSPO-UI.jpg`](../../src/assets/INSPO-UI.jpg).
- White is the primary work surface; auxiliary surfaces organize content rather than decorate it.
- Lime is a fill for active states and key actions, always paired with near-black text/icons. Never use lime text on a light surface.
- Preserve existing page inventory, routes, data, and interactions. These boards are static design studies.
- Montserrat is the only UI font. Noto Serif is not used in this direction.

## Tokens

The source of truth is [`design-tokens.css`](./design-tokens.css). It defines the exact supplied colors, derived semantic shades, shadcn role aliases, type scale, spacing, radii, shadows, and motion. Tailwind and shadcn roles are mapped to the CSS custom properties directly (`var(--background)`, etc.) in the production theme.

| Role | Token | Value |
|---|---|---|
| Accent | `--accent` | `#cffc49` |
| Primary surface | `--surface-primary` | `#fdfdfd` |
| Auxiliary surface | `--surface-auxiliary` | `#f6f6f4` |
| Primary text / dark surface | `--text-primary`, `--surface-dark` | `#0f1312` |
| Logo on dark | `--logo-on-dark` | `#888c8b` |
| Muted text | `--text-muted` | `#59615d` |
| Inactive navigation text | `--nav-text-muted` | `#d8ddda` |
| Accent hover | `--accent-hover` | `#b9e83f` |
| Soft hover surface | `--surface-hover` | `#ecefea` |
| Control border / focus | `--border-control`, `--focus-ring` | `#828985`, `#0f1312` |
| Success | `--success-text` / `--success-surface` | `#14532d` / `#dcfce7` |
| Warning | `--warning-text` / `--warning-surface` | `#854d0e` / `#fef3c7` |
| Destructive | `--danger-text` / `--danger-surface` | `#991b1b` / `#fee2e2` |
| Informational | `--info-text` / `--info-surface` | `#1e3a8a` / `#dbeafe` |

Contrast checked for the proposed pairs: near-black on primary 18.40:1, auxiliary 17.29:1, and accent 15.75:1; logo gray on dark 5.50:1; inactive nav text on dark 13.61:1; muted text on primary 6.27:1 and auxiliary 5.89:1. Success, warning, destructive, and info text on their status surfaces are 8.30:1, 6.15:1, 6.80:1, and 8.49:1. Control borders reach 3.52:1 on primary and 3.31:1 on auxiliary. Decorative card borders are not used to communicate state; controls use a 3px near-black focus outline.

## Type scale

Montserrat variable (`wght 100..900`), with fixed UI weights: Display 40/48 700; H1 32/40 700; H2 24/32 700; H3 20/28 650; H4 16/24 600; Body 14/20 400; Small 12/16 500; Caption 11/16 500. Use Noto Serif only if a later approved screen has a specific editorial display need.

## Spacing, shape, elevation

- Spacing: 4, 8, 12, 16, 24, 32, 48, 64px only.
- App shell: 256px sidebar, 64px topbar; page padding 32px desktop, 24px tablet, 16px mobile.
- Cards: 24px padding, 12px radius; larger grouped panels use 16px radius.
- Controls: 48px button and form-control height; 12px radius.
- Use a soft two-layer card shadow, restrained border, and 200ms transitions. Respect reduced-motion preferences in production.

## Component map

- **Shell/navigation:** shadcn Sidebar + Sheet for the mobile navigation, with shadcn Dropdown Menu and Popover for existing profile/notification surfaces. Keep `AppShell` as the shared role shell; only its existing nav items vary by role.
- **Buttons, cards, badges, form controls, tabs, tables, dialogs:** shadcn Button, Card, Badge, Input/Textarea/Select, Tabs, Table, Dialog, and Alert Dialog. Preserve the existing status-to-variant mapping as an adapter, not new business logic.
- **Toasts:** Sonner is wired through the existing toast API, using the shadcn integration.
- **Page header:** keep as a small composition of shadcn Breadcrumb, typography, and existing action slots; no standalone primitive replaces this pattern.
- **KPIs:** compose shadcn Card with type and Lucide icon; no dedicated KPI primitive is needed.
- **Loading/empty/error:** shadcn Skeleton and Alert, with the supplied `homepage.svg` for empty/welcome states and `errors.svg` for errors. Preserve existing messages/retry behavior.
- **Maps and brand:** keep the existing Leaflet LocationMap and Rescue Link logo; they are domain/brand components without a generic replacement.
- **Pick UI primitives:** its curated list recommends Base UI for unstyled primitives. shadcn already covers the required primitives and is the requested primary library, so don't add a second primitive system. No extra Pick UI dependency is needed for this module.

The Pick UI recommendations above come from the installed agent skill at [`../../.agents/skills/pick-ui-library/SKILL.md`](../../.agents/skills/pick-ui-library/SKILL.md). Charts and animated counters are not requested by the current screen brief, and no virtualization trigger (1,000+ rows) appeared in the audit.

## Direction A shell and dashboard

A dark, full-height 256px sidebar; light 64px topbar; lime-filled active nav item; white main canvas; three KPI cards; an 8/4-column partner-availability/quick-actions row; approvals and activity in a balanced two-card row. Carry the exact shell into other roles, swapping only their existing nav items.

## Out-of-scope logic list

Carry forward without changing: Super Admin activity notifications are mapped as read; user role changes apply immediately from the profile select; confirmation dialogs close immediately on confirm. Revisit only with explicit scope approval.
