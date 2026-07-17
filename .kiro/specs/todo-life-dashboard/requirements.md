# Requirements Document

## Introduction

The **To-do List Life Dashboard** is a single-page web application built with HTML, CSS, and Vanilla JavaScript. It provides a personal productivity hub in the browser — combining a live greeting, a Pomodoro focus timer, a prioritised to-do list, a theme toggle, and a quick-link launcher — with all data persisted in the browser's Local Storage. No backend, no framework, no build step.

---

## Glossary

- **Dashboard**: The single HTML page that hosts all widgets.
- **Greeting_Widget**: The section displaying the current time, date, and a personalised greeting.
- **Timer_Widget**: The Pomodoro-style countdown timer section.
- **Todo_Widget**: The task management section.
- **QuickLinks_Widget**: The section displaying user-defined shortcut buttons.
- **Theme_Controller**: The component responsible for toggling and persisting the colour theme.
- **Storage**: The browser's `localStorage` API.
- **Task**: An individual to-do item with a title, priority level, and completion status.
- **Priority**: A discrete ranking applied to a Task; one of `High`, `Medium`, or `Low`.
- **Session_Duration**: The countdown duration (in minutes) configured for the Timer_Widget.
- **Quick_Link**: A user-defined label–URL pair stored in Storage and rendered as a clickable button.
- **Light_Mode**: The default colour theme using a light background palette.
- **Dark_Mode**: An alternative colour theme using a dark background palette.

---

## Requirements

### Requirement 1: Live Greeting

**User Story:** As a user, I want to see the current time, date, and a personalised greeting, so that the dashboard immediately orients me in my day.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in `HH:MM` format, updated every minute.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., `Sunday, 13 July 2025`).
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting `Good morning`.
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting `Good afternoon`.
5. WHEN the local hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting `Good evening`.
6. WHEN the local hour is between 21:00 and 04:59, THE Greeting_Widget SHALL display the greeting `Good night`.
7. WHEN a user submits a non-empty name via the name input field, THE Greeting_Widget SHALL append the submitted name to the greeting (e.g., `Good morning, Michelle`).
8. WHEN a name is saved, THE Greeting_Widget SHALL persist the name in Storage so that it survives a page reload.
9. WHEN the Dashboard loads and a saved name exists in Storage, THE Greeting_Widget SHALL display the greeting with that saved name.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a configurable countdown timer, so that I can manage focused work sessions using the Pomodoro technique.

#### Acceptance Criteria

1. THE Timer_Widget SHALL display a countdown in `MM:SS` format.
2. THE Timer_Widget SHALL default to a Session_Duration of 25 minutes on first load.
3. WHEN the user clicks the Start button and the timer is not running, THE Timer_Widget SHALL begin counting down from the current Session_Duration.
4. WHEN the user clicks the Stop button and the timer is running, THE Timer_Widget SHALL pause the countdown at the current remaining time.
5. WHEN the user clicks the Reset button, THE Timer_Widget SHALL stop the countdown and restore the display to the configured Session_Duration.
6. WHEN the countdown reaches `00:00`, THE Timer_Widget SHALL stop automatically and play an audible or visual alert to notify the user.
7. WHEN the user enters a valid positive integer in the duration input field and confirms, THE Timer_Widget SHALL update the Session_Duration to the entered value in minutes and reset the display.
8. IF the user enters a value less than 1 or greater than 180 in the duration input field, THEN THE Timer_Widget SHALL display an inline validation message, retain the previous Session_Duration, and SHALL NOT update or persist the invalid value.
9. WHEN a valid Session_Duration is confirmed, THE Timer_Widget SHALL persist it in Storage so that it survives a page reload.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to manage a prioritised task list, so that I can track and organise my daily responsibilities.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task title via the task input field, THE Todo_Widget SHALL add a new Task with the submitted title, the selected Priority, and a completion status of `incomplete`.
2. IF the user submits an empty task title, THEN THE Todo_Widget SHALL display an inline validation message and SHALL NOT add a Task.
3. THE Todo_Widget SHALL display each Task with its title, Priority badge, and a completion toggle control.
4. WHEN the user activates the completion toggle on an incomplete Task, THE Todo_Widget SHALL mark that Task as `complete` and apply a visual distinction (e.g., strikethrough text).
5. WHEN the user activates the completion toggle on a complete Task, THE Todo_Widget SHALL mark that Task as `incomplete` and remove the visual distinction.
6. WHEN the user clicks the Edit action on a Task, THE Todo_Widget SHALL make the task title inline-editable and allow the user to update the title and Priority.
7. WHEN the user confirms an edit with a non-empty title, THE Todo_Widget SHALL save the updated title and Priority.
8. IF the user confirms an edit with an empty title, THEN THE Todo_Widget SHALL discard the edit and retain the original title.
9. WHEN the user clicks the Delete action on a Task, THE Todo_Widget SHALL remove that Task from the list.
10. WHEN the user selects a sort option, THE Todo_Widget SHALL reorder the displayed Task list: `Priority` sort orders tasks as High → Medium → Low, and `Default` sort maintains insertion order.
11. WHEN a Task is added, edited, deleted, or toggled, THE Todo_Widget SHALL persist the updated Task list in Storage.
12. WHEN the Dashboard loads, THE Todo_Widget SHALL restore and display all Tasks previously saved in Storage; IF restoration fails due to corrupted or unparseable data, THEN THE Todo_Widget SHALL display an empty task list and allow the user to continue normally.

---

### Requirement 4: Theme Toggle

**User Story:** As a user, I want to switch between light and dark themes, so that the dashboard suits my visual preference and ambient lighting.

#### Acceptance Criteria

1. THE Dashboard SHALL default to Light_Mode on first load.
2. WHEN the user activates the theme toggle control while in Light_Mode, THE Theme_Controller SHALL switch the Dashboard to Dark_Mode.
3. WHEN the user activates the theme toggle control while in Dark_Mode, THE Theme_Controller SHALL switch the Dashboard to Light_Mode.
4. WHEN the active theme changes, THE Theme_Controller SHALL persist the selected theme in Storage.
5. WHEN the Dashboard loads and a saved theme exists in Storage, THE Theme_Controller SHALL apply the saved theme before the page is rendered to the user, preventing a flash of the wrong theme.

---

### Requirement 5: Quick Links

**User Story:** As a user, I want to save and launch shortcut buttons to my favourite websites, so that I can navigate quickly without memorising URLs.

#### Acceptance Criteria

1. WHEN the user submits a non-empty label and a valid URL via the Quick Link form, THE QuickLinks_Widget SHALL add a new Quick_Link button to the display.
2. IF the user submits an empty label or an empty URL, THEN THE QuickLinks_Widget SHALL display an inline validation message and SHALL NOT add a Quick_Link.
3. IF the user submits a URL that does not begin with `http://` or `https://`, THEN THE QuickLinks_Widget SHALL prefix the URL with `https://` before saving.
4. WHEN the user clicks a Quick_Link button, THE QuickLinks_Widget SHALL open the associated URL in a new browser tab.
5. WHEN the user clicks the Delete action on a Quick_Link, THE QuickLinks_Widget SHALL remove that Quick_Link from the display.
6. WHEN a Quick_Link is added or deleted, THE QuickLinks_Widget SHALL persist the updated Quick_Link list in Storage.
7. WHEN the Dashboard loads, THE QuickLinks_Widget SHALL restore and display all Quick_Links previously saved in Storage.

---

### Requirement 6: Responsive Layout and Performance

**User Story:** As a user, I want the dashboard to load quickly and look good on any screen size, so that I can use it on a desktop, tablet, or wide monitor without configuration.

#### Acceptance Criteria

1. THE Dashboard SHALL load and become interactive within 3 seconds on a standard broadband connection with no external network requests.
2. THE Dashboard SHALL render correctly at viewport widths from 320 px to 2560 px without horizontal scrolling; graceful degradation is acceptable below 320 px.
3. WHEN the user interacts with any widget control (button click, input), THE Dashboard SHALL reflect the change in the UI within 100 ms.
4. THE Dashboard SHALL consist of exactly one HTML file, one CSS file, and one JavaScript file, with no external stylesheet or script dependencies.

---

### Requirement 7: Data Persistence Contract

**User Story:** As a user, I want all my data to be saved automatically, so that I never lose my tasks, links, or settings between sessions.

#### Acceptance Criteria

1. THE Storage SHALL persist Task list data under a consistent, application-specific key (e.g., `tld_tasks`).
2. THE Storage SHALL persist Quick_Link list data under a consistent, application-specific key (e.g., `tld_links`).
3. THE Storage SHALL persist the user's name under a consistent, application-specific key (e.g., `tld_name`).
4. THE Storage SHALL persist the active theme under a consistent, application-specific key (e.g., `tld_theme`).
5. THE Storage SHALL persist the Session_Duration under a consistent, application-specific key (e.g., `tld_duration`).
6. IF Storage data is corrupted or unparseable for any key, THEN THE Dashboard SHALL silently discard the corrupted value and initialise that key to its default state without throwing an unhandled error; IF the corruption-handling process itself fails, THEN THE Dashboard SHALL throw a handled error to signal the failure.
