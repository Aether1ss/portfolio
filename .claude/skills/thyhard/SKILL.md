---
name: thyhard
description: "One command that runs the whole design toolkit at once: Taste skill, Impeccable, Emil Kowalski's skills, the Figma MCP and Playwright CLI. Use when the user types /thyhard or says thyhard, for any frontend design, redesign, polish, animation, review or Figma-to-code task."
user-invocable: true
argument-hint: "[task, Figma link, file or URL]"
---

# thyhard: the whole toolkit in one command

The user's request is the arguments of this command (or their latest message if there are none).
Reply to the user in the language they write in (usually Russian).

The skills below live in `.claude/skills/<name>/SKILL.md`. "Load" a skill means: Read its SKILL.md
with the Read tool and follow it, including the reference files it tells you to open. Load a skill
once per conversation; do not re-read it if it is already in context.

## Step 1. Always load the core (every run)

1. `.claude/skills/taste-skill/SKILL.md`: composition, copy, photos, sections, finish gate.
2. `.claude/skills/impeccable/SKILL.md`: design direction, critique/audit/polish commands.
3. `.claude/skills/emil-design-eng/SKILL.md`: interaction details, motion and polish.

When they disagree, the stricter rule wins; on visual composition Taste leads, on motion Emil leads,
on audit/critique structure Impeccable leads.

## Step 2. Add the specialists the task needs

Pick every one that matches; skip the rest.

| The task involves | Load |
|---|---|
| A Figma link or "из фигмы" / Figma design | Use the **figma** MCP tools (get design context, variables, screenshots) before writing code. If its tools are missing or need sign-in, tell the user to sign in to Figma via `/mcp`. |
| Building a new animation or transition | `animate` |
| Several elements moving together, stagger, entrance | `choreograph` |
| Drag, swipe, sheets, drawers | `gestures` |
| Janky, dropped frames, will-change | `animation-performance` |
| Reviewing existing motion | `review-animations` |
| Auditing the motion of a whole app | `improve-animations` |
| "What could be animated" | `find-animation-opportunities` |
| "Too much animation", feels slow | `remove-animations` |
| Animations that jump when interrupted | `interrupt-ui` |
| Content jumping on load, CLS | `fix-layout-shift` |
| Stress test, edge cases, worst-case data | `break-ui` |
| Phone / PWA / mobile web feel | `mobile-native` |
| Apple-style UI, springs, materials | `apple-design` |
| React Native / Expo | `animate-expo` |
| Swift / SwiftUI code | `write-swift` |
| Toasts with Sonner | `ask-sonner` |
| Choosing a UI library | `pick-ui-library` |
| Quick prototype of several options | `prototype` |
| Naming a motion effect | `animation-vocabulary` |
| Learning the user's taste from examples | `learn-taste` |
| A question to Emil's philosophy | `ask-emil` |

## Step 3. Do the work

Build or change the interface following the loaded skills, inside this repository.

## Step 4. Check it in a real browser

Load `.claude/skills/playwright-cli/SKILL.md` and use `playwright-cli` (if the command is not found, install it first with
`npm install -g @playwright/cli@latest`) to open the page, take screenshots at desktop and
mobile widths, and click through the interactions. Fix what you see, then run the finish gate of
Taste skill and a short Impeccable audit before reporting.

## Step 5. Report

Tell the user briefly which skills were used, what was built or changed, where the files are, and
what was checked in the browser.
