# Design Document: To-do List Life Dashboard

## Overview

The To-do List Life Dashboard is a zero-dependency, single-page web application delivered as three static files: `index.html`, `styles.css`, and `app.js`. It runs entirely in the browser with no build step, no framework, and no backend. All persistent state lives in `localStorage`.

The application is structured as a collection of five independent widgets — Greeting, Timer, Todo, Theme, and QuickLinks — each owning its own DOM section, logic module, and storage key. A thin `App` bootstrap layer initialises all widgets on `DOMContentLoaded` and coordinates the one cross-cutting concern: theme application must happen before first paint to avoid a flash of unstyled content.

### Key Design Decisions

- **Module pattern over global functions**: Each widget is wrapped in an IIFE or object literal to avoid namespace pollution, keeping the single `app.js` file organised without a build step.
- **Event delegation over per-element listeners**: The Todo and QuickLinks lists use a single delegated listener on the container rather than attaching listeners to every item, making dynamic list updates simpler.
- **Storage abstraction**: A small `Storage` helper centralises all `localStorage` reads and writes, providing a consistent error-boundary for corrupted data (Requirement 7.6).
- **Theme applied before render**: The theme class is applied to `<html>` synchronously from a `<script>` tag in `<head>`, ahead of CSS loading, to prevent the flash of wrong theme (Requirement 4.5).

---

## Architecture

The application follows a simple **widget-per-concern** architecture. There is no shared reactive state — each widget reads from and writes to `localStorage` independently, and updates its own DOM slice.

```mermaid
graph TD
    A[index.html] -->|loads| B[styles.css]
    A -->|loads| C[app.js]
    C --> D[StorageHelper]
    C --> E[GreetingWidget]
    C --> F[TimerWidget]
    C --> G[TodoWidget]
    C --> H[ThemeController]
    C --> I[QuickLinksWidget]
    D -->|read/write| J[(localStorage)]
    E --> D
    F --> D
    G --> D
    H --> D
    I --> D
```

### Startup Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant head_script as <head> inline script
    participant DOMContentLoaded
    participant App

    Browser->>head_script: Parse <head>
    head_script->>Browser: Read tld_theme from localStorage
    head_script->>Browser: Apply theme class to <html> (prevents FOUC)
    Browser->>DOMContentLoaded: DOM ready
    DOMContentLoaded->>App: bootstrap()
    App->>App: GreetingWidget.init()
    App->>App: TimerWidget.init()
    App->>App: TodoWidget.init()
    App->>App: QuickLinksWidget.init()
    App->>App: ThemeController.init()
```

---

## Components and Interfaces

### StorageHelper

Central read/write wrapper around `localStorage`. All widget storage goes through this module.

```js
StorageHelper = {
  get(key, defaultValue)   // JSON.parse with try/catch; returns defaultValue on any error
  set(key, value)          // JSON.stringify + localStorage.setItem; throws handled error on failure
  remove(key)              // localStorage.removeItem
}
```

Constants for all storage keys:

| Constant | Key String |
|---|---|
| `KEYS.TASKS` | `tld_tasks` |
| `KEYS.LINKS` | `tld_links` |
| `KEYS.NAME` | `tld_name` |
| `KEYS.THEME` | `tld_theme` |
| `KEYS.DURATION` | `tld_duration` |

### GreetingWidget

Manages the time display, date display, and greeting message.

```js
GreetingWidget = {
  init()            // Attach event listeners, restore name, start clock interval
  renderClock()     // Update time and date elements (called every 60 seconds)
  renderGreeting()  // Compute and display greeting string based on current hour
  saveName(name)    // Validate, persist, re-render greeting with name
  getGreetingPhrase(hour)  // Pure function: hour → greeting string
}
```

Clock interval: `setInterval(renderClock, 60_000)` — also called once immediately on `init()`.

### TimerWidget

Manages the Pomodoro countdown, including start/stop/reset and duration configuration.

```js
TimerWidget = {
  init()                    // Restore duration, render display, attach listeners
  start()                   // Begin countdown via setInterval(tick, 1000)
  stop()                    // Clear interval, preserve remaining time
  reset()                   // Clear interval, restore display to sessionDuration
  tick()                    // Decrement remaining time, update display, trigger alert at 00:00
  setDuration(minutes)      // Validate, persist, reset display
  validateDuration(value)   // Pure function: value → { valid: boolean, error: string|null }
  formatTime(totalSeconds)  // Pure function: seconds → "MM:SS" string
  renderDisplay()           // Update the timer DOM element
  alert()                   // Visual + audible notification (Web Audio API oscillator or CSS flash)
}
```

State held in closure: `sessionDuration` (minutes), `remainingSeconds`, `intervalId`.

### TodoWidget

Manages the task list CRUD, sorting, and persistence.

```js
TodoWidget = {
  init()                      // Restore tasks, render list, attach listeners
  addTask(title, priority)    // Validate, create Task object, append, persist, re-render
  deleteTask(id)              // Remove task by id, persist, re-render
  toggleTask(id)              // Flip complete/incomplete, persist, re-render
  editTask(id, title, priority) // Validate, update task, persist, re-render
  sortTasks(mode)             // Return sorted copy: 'priority' | 'default'
  renderList(tasks)           // Rebuild task list DOM from array
  renderItem(task)            // Return a single <li> element for a task
  persistTasks()              // Write current tasks array to StorageHelper
}
```

### ThemeController

```js
ThemeController = {
  init()      // Read saved theme, apply to <html>, sync toggle state
  toggle()    // Flip theme, persist, update DOM
  apply(theme) // Set/remove 'dark' class on <html>
}
```

The inline `<head>` script calls a minimal version of `apply()` directly (no module dependency) to prevent FOUC.

### QuickLinksWidget

```js
QuickLinksWidget = {
  init()                    // Restore links, render, attach listeners
  addLink(label, url)       // Validate, normalise URL, add to list, persist, re-render
  deleteLink(id)            // Remove by id, persist, re-render
  normaliseUrl(url)         // Pure function: prefix https:// if no scheme present
  validateLink(label, url)  // Pure function: { valid: boolean, errors: string[] }
  renderList(links)         // Rebuild links DOM from array
  renderItem(link)          // Return a single button element for a link
  persistLinks()            // Write current links array to StorageHelper
}
```

---

## Data Models

All persistent data is serialised to JSON and stored in `localStorage`. The application works only with in-memory JavaScript objects; `StorageHelper` handles serialisation/deserialisation at the boundary.

### Task

```js
/**
 * @typedef {Object} Task
 * @property {string} id          - UUID v4 generated at creation time (crypto.randomUUID())
 * @property {string} title       - Non-empty string; max 200 characters
 * @property {'High'|'Medium'|'Low'} priority
 * @property {boolean} complete   - false on creation
 * @property {number} createdAt   - Unix timestamp (Date.now()) for default-sort ordering
 */
```

### Quick_Link

```js
/**
 * @typedef {Object} QuickLink
 * @property {string} id     - UUID v4 generated at creation time
 * @property {string} label  - Non-empty display label
 * @property {string} url    - Full URL beginning with http:// or https://
 */
```

### Storage Schema

| Key | Type | Default |
|---|---|---|
| `tld_tasks` | `Task[]` | `[]` |
| `tld_links` | `QuickLink[]` | `[]` |
| `tld_name` | `string` | `""` |
| `tld_theme` | `"light" \| "dark"` | `"light"` |
| `tld_duration` | `number` (minutes, 1–180) | `25` |

### Validation Rules Summary

| Field | Rule |
|---|---|
| Task title | Non-empty after trim |
| Task priority | One of `High`, `Medium`, `Low` |
| Timer duration | Integer, 1 ≤ value ≤ 180 |
| Quick Link label | Non-empty after trim |
| Quick Link URL | Non-empty after trim; prepend `https://` if no scheme |
| User name | Non-empty after trim before saving |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting phrase covers all hours with no gaps or overlaps

*For any* integer hour in the range [0, 23], `getGreetingPhrase(hour)` SHALL return exactly one of `"Good morning"`, `"Good afternoon"`, `"Good evening"`, or `"Good night"`. Every possible hour maps to exactly one phrase (no gaps), and no hour maps to more than one phrase (no overlaps). The wrap-around range 21–04 for `"Good night"` must be handled correctly.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Name persistence round-trip

*For any* non-empty string name, calling `saveName(name)` followed by `StorageHelper.get(KEYS.NAME, "")` SHALL return a value equal to the original name.

**Validates: Requirements 1.8**

---

### Property 3: Timer format is valid MM:SS and round-trips

*For any* non-negative integer number of seconds in the range [0, 10800], `formatTime(seconds)` SHALL return a string matching `/^\d{2}:\d{2}$/`, and converting that string back to total seconds SHALL yield the original input.

**Validates: Requirements 2.1**

---

### Property 4: Duration validation accepts [1, 180] and rejects all else

*For any* integer in the range [1, 180], `validateDuration(value)` SHALL return `{ valid: true }`. *For any* value outside that range (including non-integers, negative numbers, zero, and values above 180), it SHALL return `{ valid: false }`.

**Validates: Requirements 2.8**

---

### Property 5: Valid task addition is reflected in storage

*For any* non-empty trimmed title string and any valid priority (`High`, `Medium`, or `Low`), after calling `addTask(title, priority)`, reading `StorageHelper.get(KEYS.TASKS, [])` SHALL return an array containing exactly one task whose `title` and `priority` match the inputs.

**Validates: Requirements 3.1, 3.11, 7.1**

---

### Property 6: Empty and whitespace-only titles are always rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `addTask(title, priority)` SHALL not add any task to the list, and the task list length SHALL remain unchanged.

**Validates: Requirements 3.2**

---

### Property 7: Rendered task item contains all required fields

*For any* Task object with a valid id, title, priority, and complete status, calling `renderItem(task)` SHALL return a DOM element whose text content includes the task's `title` and `priority`, and that contains a completion toggle control.

**Validates: Requirements 3.3**

---

### Property 8: Task completion toggle is its own inverse

*For any* task in the task list, calling `toggleTask(id)` twice SHALL return the task to its original `complete` boolean value. The task list length SHALL remain unchanged throughout both toggle operations.

**Validates: Requirements 3.4, 3.5**

---

### Property 9: Task deletion shrinks the list by exactly one

*For any* non-empty task list, calling `deleteTask(id)` for a task that exists SHALL result in a task list of length `N - 1` where `N` was the original length, and no task with the deleted `id` SHALL appear in the list.

**Validates: Requirements 3.9**

---

### Property 10: Priority sort preserves set membership and enforces ordering

*For any* array of tasks, applying `sortTasks('priority')` SHALL return an array of the same length containing tasks with the same ids as the input, and the result SHALL have no `Low` or `Medium` priority task appearing before a task of strictly higher priority.

**Validates: Requirements 3.10**

---

### Property 11: Theme toggle is its own inverse

*For any* initial theme state (`"light"` or `"dark"`), calling `toggle()` twice SHALL result in the same theme being applied and persisted as the initial state.

**Validates: Requirements 4.2, 4.3**

---

### Property 12: Valid quick link addition is reflected in storage

*For any* non-empty label string and URL string that, after normalisation, begins with `http://` or `https://`, calling `addLink(label, url)` SHALL result in `StorageHelper.get(KEYS.LINKS, [])` containing a `QuickLink` whose `label` matches the input and whose `url` is the normalised URL.

**Validates: Requirements 5.1, 5.6, 7.2**

---

### Property 13: Empty label or URL is always rejected

*For any* combination where either the label or the URL is empty or whitespace-only, calling `addLink(label, url)` SHALL not add any link to the list, and the link list length SHALL remain unchanged.

**Validates: Requirements 5.2**

---

### Property 14: URL normalisation is idempotent

*For any* URL string, `normaliseUrl(normaliseUrl(url))` SHALL equal `normaliseUrl(url)`. Additionally, *for any* URL that already begins with `http://` or `https://`, `normaliseUrl` SHALL return it unchanged.

**Validates: Requirements 5.3**

---

### Property 15: Storage round-trip preserves data for any valid collection

*For any* valid `Task[]` or `QuickLink[]` array, calling `StorageHelper.set(key, array)` followed by `StorageHelper.get(key, [])` SHALL return a deeply-equal copy of the original array.

**Validates: Requirements 7.1, 7.2, 7.5**

---

### Property 16: Corrupted storage always falls back to default without throwing

*For any* arbitrary string that is not valid JSON (or is valid JSON of the wrong type), calling `StorageHelper.get(key, defaultValue)` SHALL return `defaultValue` and SHALL NOT throw any unhandled exception.

**Validates: Requirements 3.12, 7.6**

---

## Error Handling

### StorageHelper Errors

`localStorage` can throw in private-browsing mode or when quota is exceeded. `StorageHelper.set()` wraps `localStorage.setItem()` in a `try/catch` and re-throws a custom `StorageWriteError` so callers can decide how to handle it. `StorageHelper.get()` always returns `defaultValue` on any parse or access error — it never propagates an exception to the UI layer.

### Timer Validation

Invalid duration entries show an inline `<span class="error-msg">` adjacent to the input field. The previous `sessionDuration` is retained. The error message is cleared when the user starts typing again.

### Task and Quick Link Validation

Inline validation messages appear directly below the relevant input. They are dismissed when the user modifies the input value.

### Edit Conflicts

If a user confirms an edit with an empty title (Requirement 3.8), the edit is silently discarded and the original title is restored — no error message is shown, matching the spec's "discard" behaviour.

### Corrupted Storage on Load

Each widget's `init()` calls `StorageHelper.get(key, defaultValue)`. If the stored JSON is corrupted, `StorageHelper.get()` returns the default (empty array or zero-value), and the widget renders as if starting fresh. A `console.warn` is emitted to aid debugging without surfacing an error to the user (satisfies Requirement 7.6's "silently discard" rule).

---

## Testing Strategy

### PBT Applicability Assessment

This feature contains several pure functions with clear input/output behaviour that are well-suited to property-based testing:

- `getGreetingPhrase(hour)` — pure function over a bounded integer domain
- `formatTime(seconds)` — pure serialiser
- `validateDuration(value)` — pure validator
- `normaliseUrl(url)` — pure string transformer
- `StorageHelper.get/set` — serialisation round-trip
- `sortTasks` — pure sort over a well-defined ordering

These are complemented by example-based tests for DOM interactions, event handlers, and integration scenarios.

### Unit Tests (example-based)

| Area | What to test |
|---|---|
| `getGreetingPhrase` | Each of the four hour boundaries (5, 12, 18, 21, 0) |
| `formatTime` | `0 → "00:00"`, `65 → "01:05"`, `3600 → "60:00"` |
| `validateDuration` | `0`, `1`, `180`, `181`, `"abc"`, negative values |
| `normaliseUrl` | Already-valid URL, naked domain, empty string |
| `TodoWidget.addTask` | Valid task, whitespace-only title, empty title |
| `TodoWidget.editTask` | Valid edit, empty-title discard |
| `TodoWidget.sortTasks` | Mixed-priority list, all-same priority, empty list |
| `StorageHelper` | Corrupted JSON fallback, normal round-trip |
| `ThemeController` | Toggle from light→dark, dark→light; persistence |
| `QuickLinksWidget.addLink` | Valid link, empty label, missing scheme |

### Property-Based Tests

Since this is a browser-only app with no build step, tests are run in a minimal Node.js test harness using **fast-check** with `node --test`. Minimum **100 iterations** per property test.

Tag format for each property test: `// Feature: todo-life-dashboard, Property N: <property_text>`

| Property | Test description |
|---|---|
| Property 1 | Generate all integers in [0, 23]; assert exactly one of the four phrases returned, no overlap, correct range mapping |
| Property 2 | Generate non-empty strings; assert name survives StorageHelper round-trip |
| Property 3 | Generate integers in [0, 10800]; assert `MM:SS` format match and round-trip equality |
| Property 4 | Generate integers and non-integers; assert valid for [1, 180], invalid for all else |
| Property 5 | Generate non-empty titles and valid priorities; assert task appears in storage after addTask |
| Property 6 | Generate whitespace-only and empty strings; assert task list length unchanged after addTask |
| Property 7 | Generate random Task objects; assert renderItem output contains title, priority, toggle control |
| Property 8 | Generate task lists and pick a task; assert toggleTask twice restores original complete state |
| Property 9 | Generate task lists with N tasks; assert deleteTask(id) produces list of length N-1 without that id |
| Property 10 | Generate mixed-priority task arrays; assert sortTasks('priority') preserves set and enforces order |
| Property 11 | Generate initial theme; assert toggle() twice returns same theme |
| Property 12 | Generate valid labels and URLs; assert addLink result appears in storage |
| Property 13 | Generate empty/whitespace labels and URLs; assert link list length unchanged after addLink |
| Property 14 | Generate URL strings; assert normaliseUrl(normaliseUrl(url)) === normaliseUrl(url); assert scheme preservation |
| Property 15 | Generate valid Task[] and QuickLink[]; assert deep equality after StorageHelper round-trip |
| Property 16 | Generate arbitrary non-JSON and wrong-type strings; assert no thrown error, default returned |

### Integration Tests

| Scenario | What to verify |
|---|---|
| Page reload with saved data | Tasks, links, name, theme, duration all restored correctly |
| Theme applied before paint | `<html>` class set before any widget `init()` runs |
| Timer end-to-end | Countdown reaches 00:00, alert fires, timer stops |
| Quick Link opens new tab | `target="_blank"` and `rel="noopener"` present on rendered link |
