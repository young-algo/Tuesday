# tuesday.

> **A fast, elegant, dark-mode task tracker for Nike Data Science, persisting status to a local, git-versionable JSON file.**

`tuesday.` is a hyper-focused, distraction-free environment built to track your data science pipeline, models, and biometrics work across multiple Nike projects. 

---

## Key Features

1. **Nike Corporate Minimalist Aesthetic**:
   - Designed on a dark-mode theme: Obsidian background (`oklch(12% 0 0)`), refined charcoal card layers (`oklch(17% 0.005 240)`), and high-contrast typography.
   - Restrained Nike Volt accenting (`oklch(88% 0.25 115)`) used strictly at $\leq 10\%$ density for active selectors and focal badges.
2. **Global Today's Focus List**:
   - A dedicated daily prioritizer view showing active tasks flagged across *all* projects.
   - Supports fluid vertical drag-and-drop reordering to prioritize your daily backlog.
3. **Frictionless Interactive Workflows**:
   - **Keyboard Navigation**: Press `N` to focus task creation, `P` to focus project creation, `Esc` to clear, and `?` to toggle the shortcuts panel.
   - **Inline Editing**: Click (or press Space/Enter on focus) directly on task titles and blocked reasons to rename them instantly.
   - **Status Cycling**: Single-click (or keyboard trigger) the status indicator to cycle tasks through `Todo` &rarr; `In Progress` &rarr; `Blocked` &rarr; `Done`.
4. **Git-Friendly Local Persistence**:
   - Autosaves state instantly to `data.json` in the root folder. You can commit your task state history directly to git.
5. **Technical Design Compliance**:
   - **Accessibility**: Full WCAG AA keyboard wayfinding support, custom outline focus highlights, and semantic ARIA labeling.
   - **Responsive Layout**: Column reflow triggers automatically on mobile viewports, scaling touch zones to compliant $44\text{px} \times 44\text{px}$ frames.
   - **Offline Resilience**: Local caching utilizing browser `localStorage` acts as a failover if the local server goes offline.

---

## Getting Started

### 1. Installation
Install Express dependencies:
```bash
npm install
```

### 2. Start the Server
Start the local Express server:
```bash
npm start
```

The tracker will launch on the first available port (defaulting to `3000`):
[http://localhost:3000](http://localhost:3000)

---

## File Structure

- `server.js` — Serves static files and provides API endpoints to read/write `data.json`.
- `data.json` — Git-versionable database file containing all project and task definitions.
- `public/`
  - `index.html` — Layout structures for the dual-pane dashboard, panels, and shortcuts.
  - `app.css` — Corporate styling, animations, variable design tokens, and media queries.
  - `app.js` — Client-side state manager, keyboard triggers, and drag-and-drop algorithms.
- `PRODUCT.md` & `DESIGN.md` — Strategic product purpose and visual system specification.
