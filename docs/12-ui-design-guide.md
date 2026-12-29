# 12 · UI design system and AI prompt guide

JU Student Market should feel welcoming, practical and consistent across the student marketplace and the Super Administrator dashboard. Both applications use a warm cream base, ink black text, burnt orange accents, and DM Sans typography. Pages should be uncluttered, readable and quick to navigate.

## 1. Typography

Use **DM Sans** throughout both applications. Manrope and Plus Jakarta Sans are acceptable alternatives if Abdisa approves a project-wide typography change. Inter and arbitrary font combinations are outside the design system.

| Use | Size | Weight |
|---|---:|---:|
| Caption, metadata, badge text | 12–13px | 400 |
| Labels, navigation, table cells | 14px | 400 or 500 |
| Body text and form inputs | 16px | 400 |
| Card titles | 18–20px | 500 |
| Section headings | 24px | 500 |
| Page headings | 28–32px | 500 |
| Large landing heading, where appropriate | 40–48px | 500 |
| Primary CTA | 14–16px | 500, or 600 for prominent CTAs |

Regular (400) and medium (500) are the standard weights. Semibold (600) is reserved for a prominent call to action. Avoid bold weights (700 and above), including big headings, table headers, prices and dashboard numbers. Establish visual hierarchy with size, spacing and position.

Use a comfortable body line height of approximately 1.5–1.6 and tighter headings around 1.2–1.3. Keep text in sentence case unless an established interface label requires capitalization. Font files are imported once by each application's shared entry point.

## 2. Color palette

| Color | Hex | CSS token | Use |
|---|---|---|---|
| Cream | `#F7F2E8` | `--color-background` | Page background and section space |
| Light cream | `#FFFBF3` | `--color-surface` | Cards, forms, menus and tables |
| Ink black | `#080402` | `--color-ink` | Main text, logos and headings |
| Warm muted ink | `#63564D` | `--color-muted` | Secondary text and metadata |
| Soft border | `#DED1C0` | `--color-border` | Decorative dividers and cards |
| Strong border | `#8C7766` | `--color-border-strong` | Input and control boundaries |
| Burnt orange | `#A53E1B` | `--color-action` | Primary CTA, link, active choice and focus |
| Deep burnt orange | `#843213` | `--color-action-hover` | Action hover and pressed states |
| Pale burnt orange | `#F3DFD3` | `--color-action-soft` | Selected backgrounds and important notices |
| Text on action | `#FFFBF3` | `--color-on-action` | Text/icons on burnt orange fills |

Cream is the dominant surface. Ink black is the dominant text color. Burnt orange is the accent that identifies meaningful actions and current selections. Avoid pure black (`#000000`), pure black overlays, default blue links, loud competing accent colors and decorative gradients.

Use pale orange with ink or dark burnt orange for a highlighted state. Use words and recognizable icons for pending, verified, rejected, failed, delivered or completed states. Ensure different statuses can be distinguished through their text and appearance, with color as an additional cue.

The selected palette gives approximately 18.3:1 contrast for ink on cream, 6.3:1 for muted ink on cream and 6.2:1 for light cream text on burnt orange. Use these readable combinations. Use the stronger control border for interactive boundaries where the soft decorative border provides insufficient contrast.

## 3. Shared design tokens

Both `frontend/src/index.css` and `admin-dashboard/src/index.css` contain the canonical CSS custom properties. Abdisa owns these shared files. Use the variables inside the assigned feature's CSS.

| Token | Value |
|---|---|
| `--font-sans` | DM Sans, system font fallback |
| `--font-weight-regular`, `--font-weight-medium`, `--font-weight-cta` | 400, 500, 600 |
| `--font-size-meta`, `--font-size-small`, `--font-size-body` | 12px, 14px, 16px |
| `--font-size-card-title`, `--font-size-section-title`, `--font-size-page-title` | 20px, 24px, 32px |
| `--space-1`, `--space-2`, `--space-3`, `--space-4` | 4px, 8px, 12px, 16px |
| `--space-6`, `--space-8`, `--space-12`, `--space-16` | 24px, 32px, 48px, 64px |
| `--radius-sm`, `--radius-md`, `--radius-lg` | 6px, 10px, 14px |
| `--control-min-height` | 44px |
| `--shadow-sm` | Subtle warm shadow for a raised surface |

Use small and medium corners on controls, forms and cards. Reserve larger corners for major surfaces. Rounded pills fit concise status labels and removable chips. Use borders and spacing to group content, with a restrained shadow when elevation communicates something.

Example feature CSS for a primary action:

```css
.primaryAction {
  min-height: var(--control-min-height);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-action);
  border-radius: var(--radius-md);
  background: var(--color-action);
  color: var(--color-on-action);
  font-family: var(--font-sans);
  font-weight: var(--font-weight-medium);
}

.primaryAction:hover {
  background: var(--color-action-hover);
}
```

Secondary actions use a light cream surface, ink text and a meaningful border or text treatment. Disabled controls have an obvious inactive state while their label remains readable. Keep the shared visible keyboard focus style.

## 4. Page layout and components

### Student marketplace and advertising

- Prioritize the user's job. A marketplace page should lead with product search, filtering, results and clear product actions. A product detail page should lead with product media, name, price, condition and availability.
- Use consistent product card image proportions, aligned text, a clear price, and compact metadata. Show sponsored labels on paid placements. Realistic product media or clearly identified fictional placeholders support the layout.
- Place one main action prominently on a page or card. Keep secondary controls quieter.
- Use responsive content widths, a consistent page heading and a flexible grid. Let the product grid and filters adapt to available width while preserving the order of content.
- Use clear form labels, inline validation, concise instructions and appropriate confirmation for important actions.

### Super Administrator dashboard

- Use the same colors, typography, corners, controls and status styles as the marketplace. Provide a compact, structured workspace for tables and moderation.
- Keep navigation, page title and relevant actions in a consistent order. Use a focused filter/search row above tables when needed.
- Align table columns by meaning and keep action placement predictable. Use readable compact row spacing, strong header distinction through tint or spacing and a muted secondary text style.
- Display relevant metrics with a medium-weight value and regular label. Use charts only when they convey useful information. Keep operational data and actions easy to scan.

### Both applications

- Use meaningful headings, labels and actions. Avoid filler headings, unnecessary explanatory copy, decorative numbering, meaningless badges, redundant cards and excess separators.
- Prefer restrained outline icons from Lucide React when they clarify an action. Use roughly 18–24px icons with consistent stroke weight and accessible text or names for interactive icons. Coordinate dependency changes through Abdisa.
- Keep feature-specific components, CSS, API functions and types in the feature's assigned directory. CSS Modules or carefully scoped feature classes protect other pages from style collisions. Abdisa owns the common shell, global styles and shared components.
- Use the shared request helper in `src/shared/http.ts`, the session context, and the assigned feature's `api.ts` for typed data fetching. Keep layout components focused on presentation.

## 5. Responsive behavior and accessibility

Develop for mobile and desktop. Check 320–375px, 768px and approximately 1280px widths. Let grids and controls reflow. Preserve access to all actions and information, with internal table scrolling or a suitable compact presentation on smaller screens.

Use semantic HTML, descriptive links, real buttons, associated form labels, visible keyboard focus, accessible modal behavior and appropriate touch sizes. Use meaningful alternative text for informative images.

Every data-driven screen should have intentional loading, empty, success and error states. Forms should display field errors, submission feedback and a recoverable failure state. Use clear labels and icons alongside color for status.

## 6. Copyable AI prompt for each UI task

Replace the placeholders with the ticket and exact paths from the team assignment before passing this prompt to a coding assistant.

```text
Design and implement a JU Student Market feature using the existing
React, TypeScript, Vite and React Router application.

Ticket: [JUSM ticket ID and title]
Owner: [GitHub username]
Application: [frontend or admin-dashboard]
Assigned feature directory: [exact path]
Assigned pages/components: [exact filenames]
User journey and required behavior: [ticket acceptance criteria]
API endpoints and response types: [existing API contract]

Read docs/01-requirements.md, docs/03-contracts.md, docs/08-team-assignments.md,
docs/09-task-backlog.md and docs/12-ui-design-guide.md.
Inspect the existing app shell, global CSS tokens, feature routes,
request helper and session context before writing code.

Follow the JU Student Market design system exactly:
- DM Sans as the single project font. Manrope and Plus Jakarta Sans are
  project-wide alternatives requiring lead approval; do not use Inter.
- Use regular 400 and medium 500, including titles, prices and table
  headers. Use semibold 600 only for a prominent primary CTA.
- Use cream #F7F2E8, light cream #FFFBF3, ink black #080402 and burnt
  orange #A53E1B. Use the CSS variables from shared index.css.
  Do not use pitch black, random accent colors, or decorative gradients.
- Use the established spacing, corner-radius, border, typography and
  focus tokens. Create a clean hierarchy through sizes and spacing.
- Make the layout warm, restrained, responsive and task-oriented.
  Student pages prioritize products and actions; admin pages prioritize
  clear data, filters, status and efficient management.
- Include loading, empty, error, validation and success states where
  relevant. Use accessible controls, labels and keyboard focus.

Implement only the assigned feature folder. Keep reusable local
components and scoped styles within that folder. Use apiRequest(),
the session context and feature api.ts/types.ts. Preserve API contracts.
Coordinate any changes to shared CSS, navigation, app shell, package
dependencies or another developer's files with Abdisa.

Avoid filler text and decorative UI. Use realistic product imagery or
synthetic fixtures appropriate for the feature. Show clear loading,
success and failure feedback tied to actual actions.

Run the application's npm run build and npm run lint. Check relevant
routes at mobile, tablet and desktop widths and include the results,
changed files and screenshots of meaningful states in the PR.
```

## 7. UI review checklist

- Both apps use the shared DM Sans font, palette and regular/medium weight hierarchy.
- Burnt orange identifies meaningful actions and active selections.
- Feature styles use shared variables and are scoped to their feature.
- The page supports its assigned user journey and avoids redundant UI.
- Navigation, content, forms and tables remain usable on mobile and desktop.
- All applicable loading, empty, success and error states are present.
- Keyboard focus, contrast, accessible labels and status meaning have been checked.
- Build and lint pass, and any design-system changes are coordinated with Abdisa.
