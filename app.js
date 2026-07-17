/**
 * app.js — To-do List Life Dashboard
 * Zero-dependency, single-file module skeleton.
 * All widgets are wrapped in IIFEs to avoid namespace pollution.
 */

/* ==========================================================================
   Storage Keys
   ========================================================================== */
var KEYS = {
  TASKS:    'tld_tasks',
  LINKS:    'tld_links',
  NAME:     'tld_name',
  THEME:    'tld_theme',
  DURATION: 'tld_duration'
};

/* ==========================================================================
   StorageHelper
   Central read/write wrapper around localStorage.
   ========================================================================== */
var StorageHelper = (function () {
  return {
    /**
     * Read and JSON-parse a value from localStorage.
     * Returns defaultValue if the key is missing or the value is unparseable.
     * @param {string} key
     * @param {*} defaultValue
     * @returns {*}
     */
    get: function (key, defaultValue) {
      try {
        var raw = localStorage.getItem(key);
        if (raw === null) return defaultValue;
        return JSON.parse(raw);
      } catch (e) {
        console.warn('[StorageHelper] Failed to read key "' + key + '":', e);
        return defaultValue;
      }
    },

    /**
     * JSON-stringify and write a value to localStorage.
     * @param {string} key
     * @param {*} value
     */
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.error('[StorageHelper] Failed to write key "' + key + '":', e);
        var err = new Error('StorageWriteError: could not persist key "' + key + '"');
        err.name = 'StorageWriteError';
        throw err;
      }
    },

    /**
     * Remove a key from localStorage.
     * @param {string} key
     */
    remove: function (key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        console.warn('[StorageHelper] Failed to remove key "' + key + '":', e);
      }
    }
  };
})();

/* ==========================================================================
   GreetingWidget
   Manages time display, date display, and personalised greeting.
   ========================================================================== */
var GreetingWidget = (function () {
  var _intervalId = null;

  return {
    /**
     * Initialise the widget: restore name, start clock, attach listeners.
     * Requirements: 1.7, 1.8, 1.9
     */
    init: function () {
      // Requirement 1.9: render greeting with saved name on load
      this.renderGreeting();

      // Requirement 1.1, 1.2: render clock immediately then every 60 seconds
      this.renderClock();
      _intervalId = setInterval(function () {
        GreetingWidget.renderClock();
      }, 60000);

      // Requirement 1.7, 1.8: attach name-submit listener
      var form = document.getElementById('greeting-name-form');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var input = document.getElementById('greeting-name-input');
          if (input) {
            GreetingWidget.saveName(input.value);
          }
        });
      }
    },

    /** Update time and date elements. */
    renderClock: function () {
      var now  = new Date();

      // Format time as HH:MM (24-hour, zero-padded) — Requirement 1.1
      var hours   = String(now.getHours()).padStart(2, '0');
      var minutes = String(now.getMinutes()).padStart(2, '0');
      var timeStr = hours + ':' + minutes;

      // Format date as "Sunday, 13 July 2025" — Requirement 1.2
      var dayNames   = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
      var dateStr = dayNames[now.getDay()] + ', ' +
                    now.getDate() + ' ' +
                    monthNames[now.getMonth()] + ' ' +
                    now.getFullYear();

      var timeEl = document.getElementById('greeting-time');
      var dateEl = document.getElementById('greeting-date');
      if (timeEl) timeEl.textContent = timeStr;
      if (dateEl) dateEl.textContent = dateStr;
    },

    /** Compute and display greeting string based on current hour. */
    renderGreeting: function () {
      var hour    = new Date().getHours();
      var phrase  = this.getGreetingPhrase(hour);
      var name    = StorageHelper.get(KEYS.NAME, '');
      var message = (name && name.trim()) ? phrase + ', ' + name.trim() : phrase;

      var el = document.getElementById('greeting-message');
      if (el) el.textContent = message;
    },

    /**
     * Validate, persist, and re-render greeting with user's name.
     * Requirement 1.7: non-empty name after trim is appended to greeting.
     * Requirement 1.8: name is persisted in storage.
     * @param {string} name
     */
    saveName: function (name) {
      if (!name || name.trim() === '') return;
      StorageHelper.set(KEYS.NAME, name.trim());
      this.renderGreeting();
    },

    /**
     * Pure function: map an hour (0–23) to a greeting phrase.
     * @param {number} hour  Integer in [0, 23]
     * @returns {string}
     */
    getGreetingPhrase: function (hour) {
      // Requirements 1.3–1.6
      if (hour >= 5  && hour <= 11) return 'Good morning';
      if (hour >= 12 && hour <= 17) return 'Good afternoon';
      if (hour >= 18 && hour <= 20) return 'Good evening';
      // hours 21–23 and 0–4 → "Good night"
      return 'Good night';
    }
  };
})();

/* ==========================================================================
   TimerWidget
   Manages Pomodoro countdown, start/stop/reset, and duration config.
   ========================================================================== */
var TimerWidget = (function () {
  var _sessionDuration  = 25;   // minutes
  var _remainingSeconds = 25 * 60;
  var _intervalId       = null;

  return {
    /** Restore duration from storage, render display, attach listeners. */
    init: function () {
      // Requirement 2.2, 2.9: restore persisted session duration
      var saved = StorageHelper.get(KEYS.DURATION, 25);
      var validation = this.validateDuration(saved);
      _sessionDuration  = validation.valid ? saved : 25;
      _remainingSeconds = _sessionDuration * 60;

      this.renderDisplay();

      // Attach button listeners
      var self = this;

      var startBtn = document.getElementById('timer-start');
      if (startBtn) {
        startBtn.addEventListener('click', function () { self.start(); });
      }

      var stopBtn = document.getElementById('timer-stop');
      if (stopBtn) {
        stopBtn.addEventListener('click', function () { self.stop(); });
      }

      var resetBtn = document.getElementById('timer-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () { self.reset(); });
      }

      // Duration form — Requirement 2.7, 2.8, 2.9
      var durationForm = document.getElementById('timer-duration-form');
      if (durationForm) {
        durationForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var input = document.getElementById('timer-duration-input');
          if (input) {
            self.setDuration(input.value);
          }
        });

        // Clear error when user types in the duration input
        var durationInput = document.getElementById('timer-duration-input');
        if (durationInput) {
          durationInput.addEventListener('input', function () {
            var errorEl = document.getElementById('timer-duration-error');
            if (errorEl) errorEl.textContent = '';
          });
        }
      }
    },

    /**
     * Begin countdown via setInterval(tick, 1000).
     * Guards against double-start (Requirement 2.3).
     */
    start: function () {
      // Guard: do nothing if already running
      if (_intervalId !== null) return;
      // Guard: do nothing if already at zero
      if (_remainingSeconds <= 0) return;

      var self = this;
      _intervalId = setInterval(function () { self.tick(); }, 1000);
    },

    /**
     * Pause countdown, preserve remaining time (Requirement 2.4).
     */
    stop: function () {
      if (_intervalId !== null) {
        clearInterval(_intervalId);
        _intervalId = null;
      }
    },

    /**
     * Stop countdown and restore display to sessionDuration (Requirement 2.5).
     */
    reset: function () {
      if (_intervalId !== null) {
        clearInterval(_intervalId);
        _intervalId = null;
      }
      _remainingSeconds = _sessionDuration * 60;
      this.renderDisplay();
    },

    /**
     * Decrement remaining time; call renderDisplay(); trigger alert at 00:00 (Requirement 2.6).
     */
    tick: function () {
      _remainingSeconds -= 1;
      this.renderDisplay();

      if (_remainingSeconds <= 0) {
        _remainingSeconds = 0;
        // Stop the interval before alerting
        if (_intervalId !== null) {
          clearInterval(_intervalId);
          _intervalId = null;
        }
        this.alert();
      }
    },

    /**
     * Validate and persist a new session duration.
     * Requirements: 2.7, 2.8, 2.9
     * @param {number|string} minutes
     */
    setDuration: function (minutes) {
      var parsed = Number(minutes);
      var result = this.validateDuration(parsed);
      var errorEl = document.getElementById('timer-duration-error');

      if (!result.valid) {
        if (errorEl) errorEl.textContent = result.error;
        return;
      }

      if (errorEl) errorEl.textContent = '';
      _sessionDuration = parsed;
      StorageHelper.set(KEYS.DURATION, _sessionDuration);
      this.reset();

      // Sync the input field to the validated value
      var input = document.getElementById('timer-duration-input');
      if (input) input.value = _sessionDuration;
    },

    /**
     * Pure function: validate a duration value.
     * Requirements: 2.8 — Integer, 1 ≤ value ≤ 180.
     * @param {*} value
     * @returns {{ valid: boolean, error: string|null }}
     */
    validateDuration: function (value) {
      if (typeof value !== 'number' && typeof value !== 'string') {
        return { valid: false, error: 'Duration must be a number between 1 and 180.' };
      }
      var num = Number(value);
      if (!Number.isInteger(num)) {
        return { valid: false, error: 'Duration must be a whole number.' };
      }
      if (num < 1) {
        return { valid: false, error: 'Duration must be at least 1 minute.' };
      }
      if (num > 180) {
        return { valid: false, error: 'Duration must be no more than 180 minutes.' };
      }
      return { valid: true, error: null };
    },

    /**
     * Pure function: convert total seconds to "MM:SS" string.
     * Requirements: 2.1 — display countdown in MM:SS format.
     * @param {number} totalSeconds  Non-negative integer in [0, 10800]
     * @returns {string}             e.g. "25:00", "01:05", "60:00"
     */
    formatTime: function (totalSeconds) {
      var mins = Math.floor(totalSeconds / 60);
      var secs = totalSeconds % 60;
      return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    },

    /** Update the #timer-display DOM element. */
    renderDisplay: function () {
      var el = document.getElementById('timer-display');
      if (el) el.textContent = this.formatTime(_remainingSeconds);
    },

    /**
     * Visual + audible notification when timer reaches 00:00 (Requirement 2.6).
     * Attempts Web Audio API oscillator tone; falls back to CSS flash class.
     */
    alert: function () {
      // --- Audible alert: Web Audio API oscillator ---
      try {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          var ctx  = new AudioCtx();
          var osc  = ctx.createOscillator();
          var gain = ctx.createGain();

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.type      = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime);          // A5 tone
          gain.gain.setValueAtTime(0.6, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 1.5);

          // Close the context after the tone ends to free resources
          osc.onended = function () {
            ctx.close();
          };
        } else {
          throw new Error('AudioContext unavailable');
        }
      } catch (e) {
        // Fallback: CSS flash on the timer widget section
        console.warn('[TimerWidget] Web Audio API unavailable, using visual alert:', e);
      }

      // --- Visual alert: CSS flash class on the widget section ---
      // Always runs (complements the audio or acts as sole alert)
      var section = document.getElementById('timer-section');
      if (section) {
        section.classList.add('timer-alert');
        // Remove the class after the animation finishes (3 × 0.5s = 1.5s)
        setTimeout(function () {
          section.classList.remove('timer-alert');
        }, 1600);
      }
    }
  };
})();

/* ==========================================================================
   TodoWidget
   Manages task list CRUD, sorting, and persistence.
   ========================================================================== */
var TodoWidget = (function () {
  var _tasks = [];

  return {
    /** Restore tasks from storage, render list, attach listeners. */
    init: function () {
      // Requirement 3.12: restore tasks from storage (corrupted → empty list via default)
      _tasks = StorageHelper.get(KEYS.TASKS, []);
      this.renderList(_tasks);

      var self = this;

      // --- "Add task" form submit listener ---
      var addForm = document.getElementById('todo-add-form');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var titleInput    = document.getElementById('todo-title-input');
          var prioritySelect = document.getElementById('todo-priority-select');
          var title    = titleInput    ? titleInput.value    : '';
          var priority = prioritySelect ? prioritySelect.value : 'Medium';

          self.addTask(title, priority);

          // Clear title input only if the task was actually added (no error)
          var errorEl = document.getElementById('todo-add-error');
          var hasError = errorEl && errorEl.textContent && errorEl.textContent.length > 0;
          if (!hasError && titleInput) {
            titleInput.value = '';
          }
        });

        // Clear error message when the user starts typing in the title input
        var titleInput = document.getElementById('todo-title-input');
        if (titleInput) {
          titleInput.addEventListener('input', function () {
            var errorEl = document.getElementById('todo-add-error');
            if (errorEl) errorEl.textContent = '';
          });
        }
      }

      // --- Delegated listener on #todo-list for toggle / delete / edit / confirm / cancel ---
      var list = document.getElementById('todo-list');
      if (list) {
        list.addEventListener('click', function (e) {
          var target = e.target;
          var cls = target.className || '';

          // Helper: get the parent <li data-id="..."> for a button click
          function getParentLi(el) {
            var node = el;
            while (node && node.tagName !== 'LI') {
              node = node.parentElement;
            }
            return node;
          }

          // Toggle (checkbox)
          if (cls.indexOf('todo-toggle') !== -1) {
            var id = target.getAttribute('data-id');
            if (id) self.toggleTask(id);
            return;
          }

          // Delete
          if (cls.indexOf('todo-delete-btn') !== -1) {
            var id = target.getAttribute('data-id');
            if (id) self.deleteTask(id);
            return;
          }

          // Confirm edit
          if (cls.indexOf('todo-confirm-btn') !== -1) {
            var id = target.getAttribute('data-id');
            var li = getParentLi(target);
            if (id && li) {
              var newTitleInput = li.querySelector('input[type="text"].todo-edit-input');
              var newPrioritySelect = li.querySelector('select.todo-edit-priority');
              var newTitle    = newTitleInput    ? newTitleInput.value    : '';
              var newPriority = newPrioritySelect ? newPrioritySelect.value : 'Medium';
              self.editTask(id, newTitle, newPriority);
              // editTask calls renderList internally when title is valid;
              // if title was empty it silently discards, so re-render to restore view
              if (!newTitle.trim()) {
                self.renderList(_tasks);
              }
            }
            return;
          }

          // Cancel edit
          if (cls.indexOf('todo-cancel-btn') !== -1) {
            self.renderList(_tasks);
            return;
          }

          // Edit — switch task item into inline-edit mode
          if (cls.indexOf('todo-edit-btn') !== -1) {
            var id = target.getAttribute('data-id');
            var li = getParentLi(target);
            if (!id || !li) return;

            // Find the task object
            var task = null;
            for (var i = 0; i < _tasks.length; i++) {
              if (_tasks[i].id === id) { task = _tasks[i]; break; }
            }
            if (!task) return;

            // Replace .todo-title span with an inline text input
            var titleSpan = li.querySelector('.todo-title');
            if (titleSpan) {
              var editInput = document.createElement('input');
              editInput.type = 'text';
              editInput.className = 'todo-edit-input';
              editInput.value = task.title;
              li.replaceChild(editInput, titleSpan);
            }

            // Replace .priority-badge span with a <select>
            var badge = li.querySelector('.priority-badge');
            if (badge) {
              var editSelect = document.createElement('select');
              editSelect.className = 'todo-edit-priority';
              ['High', 'Medium', 'Low'].forEach(function (p) {
                var opt = document.createElement('option');
                opt.value = p;
                opt.textContent = p;
                if (p === task.priority) opt.selected = true;
                editSelect.appendChild(opt);
              });
              li.replaceChild(editSelect, badge);
            }

            // Replace edit button with "✅" confirm button
            var confirmBtn = document.createElement('button');
            confirmBtn.type = 'button';
            confirmBtn.className = 'btn btn--icon todo-confirm-btn';
            confirmBtn.setAttribute('data-id', id);
            confirmBtn.setAttribute('aria-label', 'Confirm edit');
            confirmBtn.textContent = '✅';
            li.replaceChild(confirmBtn, target);

            // Replace delete button with "❌" cancel button
            var deleteBtn = li.querySelector('.todo-delete-btn');
            if (deleteBtn) {
              var cancelBtn = document.createElement('button');
              cancelBtn.type = 'button';
              cancelBtn.className = 'btn btn--icon todo-cancel-btn';
              cancelBtn.setAttribute('data-id', id);
              cancelBtn.setAttribute('aria-label', 'Cancel edit');
              cancelBtn.textContent = '❌';
              li.replaceChild(cancelBtn, deleteBtn);
            }
            return;
          }
        });
      }

      // --- Sort select change listener ---
      var sortSelect = document.getElementById('todo-sort-select');
      if (sortSelect) {
        sortSelect.addEventListener('change', function () {
          self.renderList(self.sortTasks(sortSelect.value));
        });
      }
    },

    /**
     * Validate, create Task, persist, re-render.
     * Requirements: 3.1, 3.2, 3.11
     * @param {string} title
     * @param {'High'|'Medium'|'Low'} priority
     */
    addTask: function (title, priority) {
      // Requirement 3.2: validate non-empty trimmed title
      var trimmedTitle = (typeof title === 'string') ? title.trim() : '';
      if (trimmedTitle === '') {
        // Show inline error for empty title
        var errorEl = document.getElementById('todo-add-error');
        if (errorEl) errorEl.textContent = 'Task title cannot be empty.';
        return;
      }

      // Clear any previous error
      var errorEl = document.getElementById('todo-add-error');
      if (errorEl) errorEl.textContent = '';

      // Requirement 3.1: create Task object with UUID and incomplete status
      var task = {
        id:        crypto.randomUUID(),
        title:     trimmedTitle,
        priority:  priority || 'Medium',
        complete:  false,
        createdAt: Date.now()
      };

      _tasks.push(task);

      // Requirement 3.11: persist after mutation
      this.persistTasks();
      this.renderList(_tasks);
    },

    /**
     * Remove task by id, persist, re-render.
     * Requirements: 3.9, 3.11
     * @param {string} id
     */
    deleteTask: function (id) {
      _tasks = _tasks.filter(function (task) { return task.id !== id; });
      // Requirement 3.11: persist after mutation
      this.persistTasks();
      this.renderList(_tasks);
    },

    /**
     * Flip complete/incomplete for a task, persist, re-render.
     * Requirements: 3.4, 3.5, 3.11
     * @param {string} id
     */
    toggleTask: function (id) {
      for (var i = 0; i < _tasks.length; i++) {
        if (_tasks[i].id === id) {
          _tasks[i].complete = !_tasks[i].complete;
          break;
        }
      }
      // Requirement 3.11: persist after mutation
      this.persistTasks();
      this.renderList(_tasks);
    },

    /**
     * Validate, update task fields, persist, re-render.
     * Requirements: 3.6, 3.7, 3.8, 3.11
     * @param {string} id
     * @param {string} title
     * @param {'High'|'Medium'|'Low'} priority
     */
    editTask: function (id, title, priority) {
      // Requirement 3.8: if title is empty/whitespace-only, silently discard the edit
      var trimmedTitle = (typeof title === 'string') ? title.trim() : '';
      if (trimmedTitle === '') {
        // Silently discard — no error message, original title is preserved
        return;
      }

      // Requirement 3.7: update the task's title and priority
      for (var i = 0; i < _tasks.length; i++) {
        if (_tasks[i].id === id) {
          _tasks[i].title    = trimmedTitle;
          _tasks[i].priority = priority || _tasks[i].priority;
          break;
        }
      }

      // Requirement 3.11: persist and re-render after mutation
      this.persistTasks();
      this.renderList(_tasks);
    },

    /**
     * Return a sorted copy of the task array.
     * Requirements: 3.10
     * @param {'priority'|'default'} mode
     * @returns {Array}
     */
    sortTasks: function (mode) {
      var copy = _tasks.slice();

      if (mode === 'priority') {
        // High → Medium → Low ordering
        var priorityOrder = { High: 0, Medium: 1, Low: 2 };
        copy.sort(function (a, b) {
          var orderA = priorityOrder.hasOwnProperty(a.priority) ? priorityOrder[a.priority] : 3;
          var orderB = priorityOrder.hasOwnProperty(b.priority) ? priorityOrder[b.priority] : 3;
          return orderA - orderB;
        });
      } else {
        // 'default' — insertion (createdAt) order
        copy.sort(function (a, b) {
          return a.createdAt - b.createdAt;
        });
      }

      return copy;
    },

    /**
     * Rebuild the task list DOM from an array.
     * Requirements: 3.3, 3.4, 3.5
     * @param {Array} tasks
     */
    renderList: function (tasks) {
      var list = document.getElementById('todo-list');
      if (!list) return;

      // Clear existing items
      list.innerHTML = '';

      // Append a rendered <li> for each task
      for (var i = 0; i < tasks.length; i++) {
        list.appendChild(this.renderItem(tasks[i]));
      }
    },

    /**
     * Return a single <li> element for a task.
     * Requirements: 3.3, 3.4, 3.5
     * @param {Object} task  - { id, title, priority, complete, createdAt }
     * @returns {HTMLLIElement}
     */
    renderItem: function (task) {
      var li = document.createElement('li');
      li.className = 'todo-item' + (task.complete ? ' complete' : '');
      li.setAttribute('data-id', task.id);

      // --- Completion toggle (checkbox) ---
      var toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.className = 'todo-toggle';
      toggle.checked = task.complete;
      toggle.setAttribute('data-id', task.id);
      toggle.setAttribute('aria-label', 'Mark task ' + (task.complete ? 'incomplete' : 'complete'));

      // --- Title span ---
      var titleSpan = document.createElement('span');
      titleSpan.className = 'todo-title';
      titleSpan.textContent = task.title;

      // --- Priority badge ---
      var badge = document.createElement('span');
      badge.className = 'priority-badge priority-' + task.priority.toLowerCase();
      badge.textContent = task.priority;

      // --- Edit button ---
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn--icon todo-edit-btn';
      editBtn.setAttribute('data-id', task.id);
      editBtn.setAttribute('aria-label', 'Edit task');
      editBtn.textContent = '✏️';

      // --- Delete button ---
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn--icon todo-delete-btn';
      deleteBtn.setAttribute('data-id', task.id);
      deleteBtn.setAttribute('aria-label', 'Delete task');
      deleteBtn.textContent = '🗑️';

      li.appendChild(toggle);
      li.appendChild(titleSpan);
      li.appendChild(badge);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);

      return li;
    },

    /** Write current tasks array to StorageHelper. */
    persistTasks: function () {
      StorageHelper.set(KEYS.TASKS, _tasks);
    },

    /**
     * Expose internal _tasks array length for testing purposes.
     * @returns {number}
     */
    _getTaskCount: function () {
      return _tasks.length;
    },

    /**
     * Expose a copy of the internal _tasks array for testing purposes.
     * @returns {Array}
     */
    _getTasks: function () {
      return _tasks.slice();
    },

    /**
     * Replace internal tasks (used by tests to reset state).
     * @param {Array} tasks
     */
    _setTasks: function (tasks) {
      _tasks = tasks.slice();
    }
  };
})();

/* ==========================================================================
   ThemeController
   Manages dark/light theme toggling and persistence.
   ========================================================================== */
var ThemeController = (function () {
  /**
   * Sync the toggle button's aria-pressed attribute to reflect the active theme.
   * The icon switching is handled purely by CSS (html.dark .theme-icon--* rules).
   * @param {'light'|'dark'} theme
   */
  function _syncToggleUI(theme) {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    // aria-pressed: true means "dark mode is active"
    btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  }

  return {
    /**
     * Read saved theme, apply to <html>, sync toggle state.
     * Defaults to 'light' when no saved value exists (Requirement 4.1).
     */
    init: function () {
      var theme = StorageHelper.get(KEYS.THEME, 'light');
      // Normalise: only 'dark' is a valid non-default value
      if (theme !== 'dark') theme = 'light';
      this.apply(theme);
      _syncToggleUI(theme);

      // Attach click listener to the toggle button
      var btn = document.getElementById('theme-toggle');
      if (btn) {
        btn.addEventListener('click', function () {
          ThemeController.toggle();
        });
      }
    },

    /**
     * Flip the current theme, persist, and update the DOM (Requirements 4.2, 4.3, 4.4).
     */
    toggle: function () {
      var isDark = document.documentElement.classList.contains('dark');
      var newTheme = isDark ? 'light' : 'dark';
      this.apply(newTheme);
      StorageHelper.set(KEYS.THEME, newTheme);
      _syncToggleUI(newTheme);
    },

    /**
     * Set or remove the 'dark' class on <html> (Requirement 4.1, 4.2, 4.3).
     * @param {'light'|'dark'} theme
     */
    apply: function (theme) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  };
})();

/* ==========================================================================
   QuickLinksWidget
   Manages quick-link CRUD and persistence.
   ========================================================================== */
var QuickLinksWidget = (function () {
  var _links = [];

  return {
    /** Restore links from storage, render, attach listeners. */
    init: function () {
      // Requirement 5.1, 5.6: restore persisted links (corrupted → empty list via default)
      var stored = StorageHelper.get(KEYS.LINKS, []);
      _links = Array.isArray(stored) ? stored : [];
      this.renderList(_links);

      var self = this;

      // Requirement 5.5: attach submit listener to add-link form
      var addForm = document.getElementById('quicklinks-add-form');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var labelInput = document.getElementById('quicklinks-label-input');
          var urlInput   = document.getElementById('quicklinks-url-input');
          var label = labelInput ? labelInput.value : '';
          var url   = urlInput   ? urlInput.value   : '';

          self.addLink(label, url);

          // Clear inputs only if no error is shown
          var errorEl = document.getElementById('quicklinks-add-error');
          var hasError = errorEl && errorEl.textContent && errorEl.textContent.length > 0;
          if (!hasError) {
            if (labelInput) labelInput.value = '';
            if (urlInput)   urlInput.value   = '';
          }
        });

        // Clear error when user types in label or url inputs
        var labelInput = document.getElementById('quicklinks-label-input');
        if (labelInput) {
          labelInput.addEventListener('input', function () {
            var errorEl = document.getElementById('quicklinks-add-error');
            if (errorEl) errorEl.textContent = '';
          });
        }

        var urlInput = document.getElementById('quicklinks-url-input');
        if (urlInput) {
          urlInput.addEventListener('input', function () {
            var errorEl = document.getElementById('quicklinks-add-error');
            if (errorEl) errorEl.textContent = '';
          });
        }
      }

      // Requirement 5.7: delegated click listener on #quicklinks-list for delete actions
      var container = document.getElementById('quicklinks-list');
      if (container) {
        container.addEventListener('click', function (e) {
          var target = e.target;
          if (target && target.className &&
              target.className.indexOf('quicklink-delete-btn') !== -1) {
            var id = target.getAttribute('data-id');
            if (id) self.deleteLink(id);
          }
        });
      }
    },

    /**
     * Validate, normalise URL, add to list, persist, re-render.
     * @param {string} label
     * @param {string} url
     */
    addLink: function (label, url) {
      // Requirement 5.2: validate before adding
      var result = this.validateLink(label, url);
      var errorEl = document.getElementById('quicklinks-add-error');

      if (!result.valid) {
        // Show inline error
        if (errorEl) errorEl.textContent = result.errors.join(' ');
        return;
      }

      // Clear any previous error
      if (errorEl) errorEl.textContent = '';

      // Requirement 5.3: normalise URL scheme
      var trimmedLabel = label.trim();
      var normalisedUrl = this.normaliseUrl(url.trim());

      // Requirement 5.1: create link object with UUID
      var link = {
        id:    crypto.randomUUID(),
        label: trimmedLabel,
        url:   normalisedUrl
      };

      _links.push(link);

      // Requirement 5.6: persist after mutation
      this.persistLinks();
      this.renderList(_links);
    },

    /**
     * Remove link by id, persist, re-render.
     * @param {string} id
     */
    deleteLink: function (id) {
      // Requirement 5.7: filter out the link with matching id
      _links = _links.filter(function (link) { return link.id !== id; });
      // Requirement 5.6: persist after mutation
      this.persistLinks();
      this.renderList(_links);
    },

    /**
     * Pure function: prefix https:// if no scheme present.
     * Requirement 5.3: if URL does not begin with http:// or https://, prepend https://
     * @param {string} url
     * @returns {string}
     */
    normaliseUrl: function (url) {
      if (/^https?:\/\//i.test(url)) {
        return url;
      }
      return 'https://' + url;
    },

    /**
     * Pure function: validate label and URL.
     * Requirement 5.2: both label and url must be non-empty after trim.
     * @param {string} label
     * @param {string} url
     * @returns {{ valid: boolean, errors: string[] }}
     */
    validateLink: function (label, url) {
      var errors = [];
      var trimmedLabel = (typeof label === 'string') ? label.trim() : '';
      var trimmedUrl   = (typeof url   === 'string') ? url.trim()   : '';

      if (trimmedLabel === '') {
        errors.push('Label cannot be empty.');
      }
      if (trimmedUrl === '') {
        errors.push('URL cannot be empty.');
      }

      if (errors.length === 0) {
        return { valid: true };
      }
      return { valid: false, errors: errors };
    },

    /**
     * Rebuild the links DOM from an array.
     * Requirements: 5.4
     * @param {Array} links
     */
    renderList: function (links) {
      var container = document.getElementById('quicklinks-list');
      if (!container) return;

      // Clear existing items
      container.innerHTML = '';

      // Append a rendered <div> for each link
      for (var i = 0; i < links.length; i++) {
        container.appendChild(this.renderItem(links[i]));
      }
    },

    /**
     * Return a single <div> element for a quick link.
     * Requirements: 5.4
     * The wrapper contains:
     *   - a <button> that opens the link URL in a new tab (target="_blank", rel="noopener")
     *   - a delete <button> to remove the link
     * @param {Object} link  - { id, label, url }
     * @returns {HTMLDivElement}
     */
    renderItem: function (link) {
      var div = document.createElement('div');
      div.className = 'quicklink-item';
      div.setAttribute('data-id', link.id);

      // --- Link button (opens URL in new tab) ---
      var linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'btn quicklink-open-btn';
      linkBtn.setAttribute('data-id', link.id);
      linkBtn.setAttribute('data-url', link.url);
      linkBtn.setAttribute('target', '_blank');
      linkBtn.setAttribute('rel', 'noopener');
      linkBtn.setAttribute('aria-label', 'Open ' + link.label);
      linkBtn.textContent = link.label;
      // Open URL in a new tab when clicked
      linkBtn.addEventListener('click', function () {
        window.open(link.url, '_blank', 'noopener');
      });

      // --- Delete button ---
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn--icon quicklink-delete-btn';
      deleteBtn.setAttribute('data-id', link.id);
      deleteBtn.setAttribute('aria-label', 'Delete ' + link.label);
      deleteBtn.textContent = '🗑️';

      div.appendChild(linkBtn);
      div.appendChild(deleteBtn);

      return div;
    },

    /** Write current links array to StorageHelper. */
    persistLinks: function () {
      // Requirement 5.6: persist links to storage
      StorageHelper.set(KEYS.LINKS, _links);
    },

    /**
     * Expose internal _links array length for testing purposes.
     * @returns {number}
     */
    _getLinkCount: function () {
      return _links.length;
    },

    /**
     * Expose a copy of the internal _links array for testing purposes.
     * @returns {Array}
     */
    _getLinks: function () {
      return _links.slice();
    },

    /**
     * Replace internal links (used by tests to reset state).
     * @param {Array} links
     */
    _setLinks: function (links) {
      _links = links.slice();
    }
  };
})();

/* ==========================================================================
   App — Bootstrap
   ========================================================================== */
var App = {
  /**
   * Initialise all widgets in sequence after DOMContentLoaded.
   * FOUC prevention is handled by the synchronous inline <head> script, which
   * reads localStorage and applies the theme class before any CSS or JS loads
   * (Requirement 4.5). ThemeController.init() here only attaches the toggle
   * listener and syncs the button's aria-pressed state.
   * Requirements: 4.5, 6.1, 6.3
   */
  bootstrap: function () {
    GreetingWidget.init();
    TimerWidget.init();
    TodoWidget.init();
    QuickLinksWidget.init();
    ThemeController.init();
  }
};

/* Start everything once the DOM is ready */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    App.bootstrap();
  });
}

/* Conditional export for Node.js test runner (no-op in browser) */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TimerWidget: TimerWidget, TodoWidget: TodoWidget, StorageHelper: StorageHelper, KEYS: KEYS, QuickLinksWidget: QuickLinksWidget };
}
