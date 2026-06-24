<!-- SEED: re-run /impeccable document once there's code to capture the actual tokens and components. -->
---
name: Tuesday Project Tracker
description: Sleek corporate minimalist task tracking for Nike data science.
colors:
  primary: "#111111"
  neutral-bg: "#0a0a0a"
  accent: "#e1ff00" # Subtle volt green used at <= 10%
---

# Design System: Tuesday Project Tracker

## 1. Overview

**Creative North Star: "Nike Corporate Minimalist"**

This system represents a hyper-focused, low-friction environment designed specifically for a Nike data scientist. It utilizes a sleek, dark-mode-first interface that minimizes cognitive load and respects the user's focus. The design avoids typical SaaS clutter, pastel indicators, and complex menus, opting instead for structural simplicity and premium typography.

**Key Characteristics:**
- **Sleek Dark Mode**: Deep black and dark gray tones form a calm backdrop.
- **Ultra-Restrained Volts**: The primary brand accent (Volt) is used sparingly for critical status or action highlights.
- **Data-Forward Denseness**: High information density utilizing monospace font details for tracking variables, statuses, and metrics.

## 2. Colors

The color strategy is highly restrained, emphasizing deep grays and blacks with a single high-visibility volt accent.

### Primary
- **Volt Accent** (#e1ff00): A vibrant neon green/yellow, used strictly for active indicators or primary buttons. It represents less than 10% of any screen surface.

### Neutral
- **Deep Obsidian Background** (#0a0a0a): The primary canvas background.
- **Refined Gray Surface** (#161616): Used for content blocks and distinct list container zones.
- **Ink Secondary** (#8e8e93): Muted gray for secondary descriptions and labels.
- **Ink Primary** (#f5f5f7): High-contrast off-white for body copy and headings.

### Named Rules
**The 10% Rule.** The Volt accent color must never occupy more than 10% of the screen space. It is reserved for high-value visual cues only.

## 3. Typography

**Display Font:** System Sans (Helvetica Neue, Arial, sans-serif)
**Body Font:** System Sans (Inter, -apple-system, sans-serif)
**Label/Mono Font:** System Monospace (SF Mono, Menlo, monospace)

### Hierarchy
- **Display** (Bold, 2rem / 32px, 1.2): Main header of the application.
- **Headline** (Medium, 1.5rem / 24px, 1.3): Project titles.
- **Title** (Regular, 1.1rem / 18px, 1.4): Active task names or column groups.
- **Body** (Regular, 0.95rem / 15px, 1.5): Task details and comments.
- **Label** (Medium, 0.8rem / 12px, 1.2, uppercase): Monospace metadata, dates, and to-do statuses.

## 4. Elevation

Depth is conveyed through tonal layering (dark grays resting on top of black) rather than heavy drop shadows. This keeps the interface feeling flat, modern, and light.

### Named Rules
**The Flat Canvas Rule.** All components sit flat against the primary backdrop. No drop shadows should be used unless identifying active drag-and-drop actions.

## 5. Components

Components will be created as lightweight, clean structures using pure CSS layout and custom elements.

### Buttons
- **Shape**: Crisp, flat edges with minimal radius (4px).
- **Style**: Dark gray outline or text-only, transitioning to light volt text on hover.

### Cards / Containers
- **Corner Style**: Minimalist rounded corners (4px).
- **Background**: Solid `#161616` container backgrounds without borders.

## 6. Do's and Don'ts

### Do:
- **Do** use System Monospace for to-do count numbers, dates, and status labels to maintain a technical data science feel.
- **Do** allow keyboard shortcuts for editing, saving, and moving tasks.
- **Do** store all tasks in a single version-controlled `data.json` file.

### Don't:
- **Don't** use Jira-style complex sidebars, dropdown configs, or multi-step modal setup flows.
- **Don't** add fake Nike logos or marketing slogans (e.g., "Just Do It" banners). The system is a tool, not an advertisement.
- **Don't** use colorful status pill backgrounds (e.g., bright red, blue, yellow tags). Status should be designated by typography, borders, or subtle indicators.
- **Don't** use border-left greater than 1px as a colored accent stripe on cards.
