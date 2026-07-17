# Implementation Plan: To-do List Life Dashboard

## Overview

Build a zero-dependency, single-page productivity dashboard as three static files (`index.html`, `styles.css`, `app.js`). State is persisted entirely in `localStorage`. Implementation proceeds layer-by-layer: shared infrastructure first, then each widget in isolation, then integration wiring, with property-based and unit tests accompanying each component.

---

## Tasks

- [ ] 1. Project scaffold and StorageHelper
  - [x] 1.1 Create the three static files with boilerplate structure
    - Create `index.html` with semantic sectioning for each widget (Greeting, Timer, Todo, Theme, QuickLinks), a `<head>` inline script placeholder, and links to `styles.css` and `app.js`
    - Create `styles.css` with CSS custom properties for light/dark themes and a reset baseline
    - Create `app.js` with an IIFE-wrapped module skeleton and a `DOMContentLoaded` bootstrap stub
    - _Requirements: 6.4_

  - [ ] 1.2 Implement `StorageHelper` with all storage keys
    - Implement `StorageHelper.get(key, defaultValue)` — `JSON.parse` wrapped in `try/catch`; returns `defaultValue` on any error and emits `console.warn`
    - Implement `StorageHelper.set(key, value)` — `JSON.stringify` + `localStorage.setItem`; throws a handled `StorageWriteError` on failure
    - Implement `StorageHelper.remove(key)`
    - Define the `KEYS` constants: `TASKS`, `LINKS`, `NAME`, `THEME`, `DURATION`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 2. Theme infrastructure (FOUC prevention + ThemeController)
  - [x] 2.1 Implement the inline `<head>` script to apply theme before first paint
    - Read `tld_theme` from `localStorage` synchronously inside a `<script>` tag in `<head>`
    - Set or remove the `dark` class on `<html>` before any CSS is applied
    - _Requirements: 4.5_

  - [x] 2.2 Implement `ThemeController` module
    - Implement `ThemeController.apply(theme)` — sets/removes `dark` class on `<html>`
    - Implement `ThemeController.init()` — reads saved theme, applies it, syncs the toggle UI element
    - Implement `ThemeController.toggle()` — flips theme, persists, updates DOM
    - Default to `"light"` when no saved value exists
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 3. CSS — layout, widget styles, and theme variables
  - [x] 3.1 Implement responsive CSS grid/flexbox layout and widget card styles
    - Define CSS custom properties (`--bg`, `--surface`, `--text`, `--accent`, etc.) for both light and dark theme
    - Implement responsive layout that works from 320 px to 2560 px without horizontal scrolling
    - Style each widget section with card/panel treatment
    - _Requirements: 6.2_

  - [x] 3.2 Implement component-level styles (timer display, task list, quick-link buttons, badges)
    - Style priority badges (`High` / `Medium` / `Low`) with distinct colours
    - Style completed task items with strikethrough visual distinction
    - Style inline validation error messages (`<span class="error-msg">`)
    - Style timer digit display for large, readable countdown text
    - _Requirements: 3.3, 3.4, 2.8_

- [ ] 4. GreetingWidget
  - [ ] 4.1 Implement `GreetingWidget.getGreetingPhrase(hour)` pure function
    - Map hour [0–4] → `"Good night"`, [5–11] → `"Good morning"`, [12–17] → `"Good afternoon"`, [18–20] → `"Good evening"`, [21–23] → `"Good night"`
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

  - [x] 4.3 Implement `GreetingWidget.renderClock()` and `GreetingWidget.renderGreeting()`
    - `renderClock()` — updates time element (`HH:MM` 24-hour) and date element (`Sunday, 13 July 2025` format)
    - `renderGreeting()` — computes phrase via `getGreetingPhrase`, appends saved name if present
    - _Requirements: 1.1, 1.2, 1.7_

  - [x] 4.4 Implement `GreetingWidget.saveName(name)` and `GreetingWidget.init()`
    - `saveName(name)` — validate non-empty after trim, persist to `tld_name`, call `renderGreeting()`
    - `init()` — restore saved name from storage, call `renderClock()` immediately, start `setInterval(renderClock, 60_000)`, attach name-submit listener
    - _Requirements: 1.7, 1.8, 1.9_

- [ ] 5. Checkpoint — test suite green before timer work
  - Ensure all implemented tests pass (`node --test`). Resolve any failures before continuing.

- [ ] 6. TimerWidget
  - [ ] 6.1 Implement `TimerWidget.formatTime(totalSeconds)` and `TimerWidget.validateDuration(value)` pure functions
    - `formatTime(seconds)` — returns `"MM:SS"` string for any integer in [0, 10800]
    - `validateDuration(value)` — returns `{ valid: true }` for integers in [1, 180]; returns `{ valid: false, error: string }` for all other values (non-integer, negative, zero, > 180)
    - _Requirements: 2.1, 2.8_

  - [x] 6.3 Implement `TimerWidget` countdown logic: `start()`, `stop()`, `reset()`, `tick()`, `alert()`
    - `start()` — guards against double-start, begins `setInterval(tick, 1000)`
    - `stop()` — clears interval, preserves `remainingSeconds`
    - `reset()` — clears interval, restores `remainingSeconds` to `sessionDuration * 60`, calls `renderDisplay()`
    - `tick()` — decrements `remainingSeconds`, calls `renderDisplay()`, calls `alert()` and stops when reaching zero
    - `alert()` — Web Audio API oscillator tone or CSS flash class for visual alert
    - _Requirements: 2.3, 2.4, 2.5, 2.6_

  - [x] 6.4 Implement `TimerWidget.setDuration(minutes)`, `TimerWidget.renderDisplay()`, and `TimerWidget.init()`
    - `setDuration(minutes)` — calls `validateDuration`, shows/clears inline error, persists to `tld_duration`, calls `reset()`
    - `renderDisplay()` — updates the timer DOM element using `formatTime(remainingSeconds)`
    - `init()` — restores `sessionDuration` from `tld_duration` (default 25), calls `renderDisplay()`, attaches Start/Stop/Reset and duration-confirm listeners
    - _Requirements: 2.2, 2.7, 2.8, 2.9_

- [ ] 7. TodoWidget
  - [x] 7.1 Implement `TodoWidget.renderItem(task)` and `TodoWidget.renderList(tasks)`
    - `renderItem(task)` — returns a `<li>` element containing title, priority badge, completion toggle, edit button, and delete button
    - `renderList(tasks)` — clears and rebuilds the task list container from the tasks array using `renderItem`
    - _Requirements: 3.3, 3.4, 3.5_

  - [ ] 7.3 Implement `TodoWidget.addTask(title, priority)`, `TodoWidget.deleteTask(id)`, `TodoWidget.toggleTask(id)`
    - `addTask` — validate non-empty trimmed title, generate UUID via `crypto.randomUUID()`, append task object, call `persistTasks()` and `renderList()`; show inline error for empty title
    - `deleteTask` — filter task by id, call `persistTasks()` and `renderList()`
    - `toggleTask` — flip `complete` boolean, call `persistTasks()` and `renderList()`
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.9, 3.11_

  - [ ] 7.5 Implement `TodoWidget.editTask(id, title, priority)` and `TodoWidget.sortTasks(mode)`
    - `editTask` — inline edit mode via event delegation; on confirm: validate non-empty title, update task, call `persistTasks()` and `renderList()`; silently discard edit if title is empty (restore original)
    - `sortTasks('priority')` — returns sorted copy: High → Medium → Low; `sortTasks('default')` — returns copy in insertion (`createdAt`) order
    - _Requirements: 3.6, 3.7, 3.8, 3.10_

  - [ ] 7.7 Implement `TodoWidget.persistTasks()` and `TodoWidget.init()`
    - `persistTasks()` — writes current tasks array to `StorageHelper.set(KEYS.TASKS, tasks)`
    - `init()` — restore tasks from `tld_tasks` (default `[]`), call `renderList()`, attach delegated listeners on container for toggle/edit/delete/sort actions
    - _Requirements: 3.11, 3.12_

- [ ] 8. Checkpoint — full widget tests green
  - Ensure all tests pass (`node --test`). Verify that `addTask`, `deleteTask`, `toggleTask`, `editTask`, and `sortTasks` behave correctly.

- [ ] 9. QuickLinksWidget
  - [ ] 9.1 Implement `QuickLinksWidget.normaliseUrl(url)` and `QuickLinksWidget.validateLink(label, url)` pure functions
    - `normaliseUrl(url)` — returns url unchanged if it starts with `http://` or `https://`; otherwise prepends `https://`
    - `validateLink(label, url)` — returns `{ valid: true }` when label and url are both non-empty after trim; returns `{ valid: false, errors: string[] }` otherwise
    - _Requirements: 5.2, 5.3_

  - [ ] 9.3 Implement `QuickLinksWidget.renderItem(link)`, `QuickLinksWidget.renderList(links)`
    - `renderItem(link)` — returns a `<div>` containing a `<button>` with `target="_blank"` and `rel="noopener"` for the link URL, and a delete button
    - `renderList(links)` — clears and rebuilds the links container from the links array using `renderItem`
    - _Requirements: 5.4_

  - [x] 9.4 Implement `QuickLinksWidget.addLink(label, url)`, `QuickLinksWidget.deleteLink(id)`, `QuickLinksWidget.persistLinks()`, and `QuickLinksWidget.init()`
    - `addLink` — calls `validateLink`, shows inline error on failure; on success calls `normaliseUrl`, generates UUID, appends link object, calls `persistLinks()` and `renderList()`
    - `deleteLink` — filters by id, calls `persistLinks()` and `renderList()`
    - `persistLinks()` — writes to `StorageHelper.set(KEYS.LINKS, links)`
    - `init()` — restore links from `tld_links` (default `[]`), call `renderList()`, attach delegated listener on container for delete actions and add-link form submit
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6, 5.7_

- [ ] 10. App bootstrap — wire all widgets together
  - [ ] 10.1 Implement the `App.bootstrap()` function in `app.js`
    - Call `GreetingWidget.init()`, `TimerWidget.init()`, `TodoWidget.init()`, `QuickLinksWidget.init()`, `ThemeController.init()` in sequence on `DOMContentLoaded`
    - Ensure the inline `<head>` script runs synchronously before any widget init (FOUC prevention already in place from task 2.1)
    - _Requirements: 4.5, 6.1, 6.3_

- [ ] 11. Final checkpoint — all tests pass, dashboard functional
  - Run `node --test` and confirm all unit, property, and integration tests pass. Visually inspect the dashboard in a browser to verify all widgets render and interact correctly. Ask the user if any questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- The `node --test` runner with `fast-check` requires no build step — tests run directly against the same JS modules used by the browser
- Checkpoints at tasks 5 and 8 provide early validation gates before the more complex widgets are built
- Property tests validate universal correctness properties across hundreds of generated inputs; unit tests cover specific examples and boundary conditions
- All three files must remain independently deployable (no bundler or build step per Requirement 6.4)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.4", "2.1"] },
    { "id": 2, "tasks": ["2.2", "3.1"] },
    { "id": 3, "tasks": ["2.3", "2.4", "3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "6.1"] },
    { "id": 5, "tasks": ["4.4", "6.2", "7.1"] },
    { "id": 6, "tasks": ["4.5", "4.6", "6.3", "7.2"] },
    { "id": 7, "tasks": ["6.4", "7.3"] },
    { "id": 8, "tasks": ["6.5", "7.4", "9.1"] },
    { "id": 9, "tasks": ["7.5", "9.2", "9.3"] },
    { "id": 10, "tasks": ["7.6", "7.7", "9.4"] },
    { "id": 11, "tasks": ["7.8", "9.5", "9.6"] },
    { "id": 12, "tasks": ["10.1"] },
    { "id": 13, "tasks": ["10.2"] }
  ]
}
```
