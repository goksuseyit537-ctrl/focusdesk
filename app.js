(() => {
  "use strict";

  const STORAGE_KEY = "focusdesk.v1";
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const todayKey = () => new Date().toLocaleDateString("en-CA");
  const defaultState = () => ({
    tasks: [],
    notes: "",
    sessions: 0,
    sessionDate: todayKey(),
    theme: "dark",
    timerMode: "focus",
    remaining: 25 * 60,
    timerRunning: false
  });

  let state = loadState();
  let timerInterval = null;
  let toastTimeout = null;
  let saveTimeout = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return defaultState();
      return { ...defaultState(), ...saved, timerRunning: false };
    } catch {
      return defaultState();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast("Speichern ist in diesem Browser nicht verfügbar.");
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function resetDailySessionsIfNeeded() {
    if (state.sessionDate !== todayKey()) {
      state.sessions = 0;
      state.sessionDate = todayKey();
      persist();
    }
  }

  function renderDate() {
    const now = new Date();
    const hour = now.getHours();
    $("#greeting").innerHTML = (hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend") + '<span class="wave"> ✨</span>';
    $("#date-full").textContent = new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" }).format(now);
    $("#date-label").textContent = new Intl.DateTimeFormat("de-DE", { year: "numeric", month: "long" }).format(now).toUpperCase();
  }

  function sortedTasks() {
    const rank = { high: 0, medium: 1, low: 2 };
    return [...state.tasks].sort((a, b) => Number(a.done) - Number(b.done) || rank[a.priority] - rank[b.priority] || a.createdAt - b.createdAt);
  }

  function taskRow(task, focus = false) {
    const isDone = task.done ? " is-done" : "";
    const checked = task.done ? " checked" : "";
    const priority = task.priority || "medium";
    return `<div class="${focus ? "focus-item" : "task-item"}${isDone}" data-task-id="${task.id}">
      <button class="check-button${checked}" data-action="toggle" aria-label="${task.done ? "Als offen markieren" : "Als erledigt markieren"}">${task.done ? "✓" : ""}</button>
      <span class="priority-dot ${priority}" title="Priorität: ${priority}"></span>
      <span class="task-title">${escapeHtml(task.title)}</span>
      ${focus ? '<span class="focus-star">✦</span>' : `<span class="task-meta">${priority === "high" ? "Hoch" : priority === "low" ? "Niedrig" : "Mittel"}</span><div class="task-actions"><button class="task-action" data-action="focus" aria-label="Fokus umschalten" title="In Top 3 aufnehmen">✦</button><button class="task-action" data-action="delete" aria-label="Aufgabe löschen" title="Löschen">×</button></div>`}
    </div>`;
  }

  function renderTasks() {
    const open = state.tasks.filter((task) => !task.done);
    const done = state.tasks.filter((task) => task.done);
    const focused = sortedTasks().filter((task) => task.focus && !task.done).slice(0, 3);

    $("#focus-list").innerHTML = focused.length
      ? focused.map((task) => taskRow(task, true)).join("")
      : '<div class="empty-state"><span class="empty-icon">✦</span><strong>Dein Fokus wartet auf dich</strong><span>Nutze ✦ bei einer Aufgabe, um sie hier anzuheften.</span></div>';

    const list = sortedTasks().filter((task) => !task.focus || task.done);
    $("#task-list").innerHTML = list.length
      ? list.map((task) => taskRow(task)).join("")
      : state.tasks.length
        ? '<div class="task-meta" style="padding:8px 3px">Alle Aufgaben sind im Fokus oder erledigt. Stark!</div>'
        : '<div class="task-meta" style="padding:8px 3px">Noch keine Aufgaben. Füge oben deine erste Aufgabe hinzu.</div>';

    $("#open-count").textContent = open.length;
    $("#done-count").textContent = done.length;
    $("#nav-task-count").textContent = open.length;
    const total = state.tasks.length;
    const progress = total ? Math.round((done.length / total) * 100) : 0;
    $("#progress-value").textContent = progress + "%";
    $("#progress-bar").style.width = progress + "%";
    $("#ring-value").textContent = progress + "%";
    $("#insight-ring").style.background = `conic-gradient(var(--purple) ${progress * 3.6}deg, #26314d ${progress * 3.6}deg)`;
    $("#progress-caption").textContent = total ? `${done.length} von ${total} Aufgaben erledigt` : "Starte mit deiner ersten Aufgabe";
    $("#insight-title").textContent = progress === 100 && total ? "Alles abgehakt. Richtig stark!" : progress > 0 ? "Du bist auf einem guten Weg." : "Alles beginnt mit dem ersten Schritt.";
    $("#insight-text").textContent = total ? `${open.length} Aufgabe${open.length === 1 ? "" : "n"} noch offen. Bleib bei deinem Tempo.` : "Lege deine erste Aufgabe an. FocusDesk hilft dir, den Überblick zu behalten.";
  }

  function addTask(title, priority) {
    const clean = title.trim();
    if (!clean) return;
    state.tasks.push({
      id: (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
      title: clean,
      priority,
      done: false,
      focus: false,
      createdAt: Date.now()
    });
    persist();
    renderTasks();
    showToast("Aufgabe hinzugefügt.");
  }

  function findTaskFromEvent(event) {
    const row = event.target.closest("[data-task-id]");
    if (!row) return null;
    return state.tasks.find((task) => task.id === row.dataset.taskId);
  }

  function handleTaskAction(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const task = findTaskFromEvent(event);
    if (!task) return;
    const action = button.dataset.action;
    if (action === "toggle") {
      task.done = !task.done;
      if (task.done) task.focus = false;
      showToast(task.done ? "Aufgabe erledigt. Gut gemacht!" : "Aufgabe wieder geöffnet.");
    } else if (action === "focus") {
      const focusedCount = state.tasks.filter((item) => item.focus && !item.done && item.id !== task.id).length;
      if (!task.focus && focusedCount >= 3) {
        showToast("Du kannst maximal drei Fokus-Aufgaben wählen.");
        return;
      }
      task.focus = !task.focus;
      showToast(task.focus ? "Zu deinem Fokus hinzugefügt." : "Aus dem Fokus entfernt.");
    } else if (action === "delete") {
      state.tasks = state.tasks.filter((item) => item.id !== task.id);
      showToast("Aufgabe gelöscht.");
    }
    persist();
    renderTasks();
  }

  const modes = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
  const modeCaptions = { focus: "Zeit für Deep Work", short: "Kurz durchatmen", long: "Richtig abschalten" };
  const modeLabels = { focus: "Fokus", short: "Kurzpause", long: "Langpause" };

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = (seconds % 60).toString().padStart(2, "0");
    return minutes + ":" + secs;
  }

  function renderTimer() {
    $("#timer-display").textContent = formatTime(state.remaining);
    $("#timer-caption").textContent = modeCaptions[state.timerMode];
    $("#timer-start").textContent = state.timerRunning ? "Ⅱ  Pause" : "▶ " + (state.remaining === 0 ? "Nochmal starten" : "Fokus starten");
    $("#timer-status").innerHTML = state.timerRunning ? "<i></i> Läuft" : "<i></i> Bereit";
    $("#timer-face").style.background = state.timerMode === "focus"
      ? "conic-gradient(#a38aff,#704ff2 220deg,#28304e 220deg 360deg)"
      : state.timerMode === "short"
        ? "conic-gradient(#43d6a0,#247d75 220deg,#28304e 220deg 360deg)"
        : "conic-gradient(#61a9ff,#4267c7 220deg,#28304e 220deg 360deg)";
    $$(".mode-button").forEach((button) => button.classList.toggle("active", button.dataset.mode === state.timerMode));
    $("#session-count").textContent = state.sessions;
  }

  function stopTimer() {
    state.timerRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
  }

  function selectMode(mode) {
    stopTimer();
    state.timerMode = mode;
    state.remaining = modes[mode];
    persist();
    renderTimer();
  }

  function tick() {
    if (state.remaining > 0) state.remaining -= 1;
    if (state.remaining <= 0) {
      state.remaining = 0;
      stopTimer();
      if (state.timerMode === "focus") {
        state.sessions += 1;
        resetDailySessionsIfNeeded();
        showToast("Fokus-Session geschafft! Zeit für eine Pause. 🎉");
      } else {
        showToast("Pause beendet. Bereit für den nächsten Schritt?");
      }
      persist();
    }
    renderTimer();
  }

  function toggleTimer() {
    if (state.timerRunning) {
      stopTimer();
      persist();
      renderTimer();
      return;
    }
    if (state.remaining <= 0) state.remaining = modes[state.timerMode];
    state.timerRunning = true;
    timerInterval = setInterval(tick, 1000);
    renderTimer();
  }

  function setupNotes() {
    const textarea = $("#daily-notes");
    textarea.value = state.notes || "";
    updateNoteCount();
    textarea.addEventListener("input", () => {
      state.notes = textarea.value;
      updateNoteCount();
      $("#save-state").textContent = "● Speichert …";
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        persist();
        $("#save-state").textContent = "● Gespeichert";
      }, 350);
    });
  }

  function updateNoteCount() {
    $("#notes-count").textContent = `${$("#daily-notes").value.length} / 5000`;
  }

  function setupTheme() {
    document.body.classList.toggle("light", state.theme === "light");
    $("#theme-toggle").textContent = state.theme === "light" ? "☾" : "☼";
    $("#theme-toggle").addEventListener("click", () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      document.body.classList.toggle("light", state.theme === "light");
      $("#theme-toggle").textContent = state.theme === "light" ? "☾" : "☼";
      persist();
    });
  }

  function setupNavigation() {
    $$(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        $$(".nav-link").forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
      });
    });
  }

  $("#task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    addTask($("#task-input").value, $("#task-priority").value);
    $("#task-input").value = "";
    $("#task-input").focus();
  });
  $("#focus-list").addEventListener("click", handleTaskAction);
  $("#task-list").addEventListener("click", handleTaskAction);
  $$(".mode-button").forEach((button) => button.addEventListener("click", () => selectMode(button.dataset.mode)));
  $("#timer-start").addEventListener("click", toggleTimer);
  $("#timer-reset").addEventListener("click", () => {
    stopTimer();
    state.remaining = modes[state.timerMode];
    persist();
    renderTimer();
    showToast("Timer zurückgesetzt.");
  });

  resetDailySessionsIfNeeded();
  renderDate();
  renderTasks();
  renderTimer();
  setupNotes();
  setupTheme();
  setupNavigation();
})();