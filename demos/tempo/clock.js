const durations = { focus: 25 * 60_000, break: 5 * 60_000 };
const time = document.querySelector("#time");
const progress = document.querySelector("#progress");
const toggle = document.querySelector("#toggle");
const status = document.querySelector("#status");
const modes = document.querySelectorAll("[data-mode]");
let mode = "focus";
let remaining = durations[mode];
let deadline = null;
let ticker = null;
const sessionsByDay = new Map();

function dayKey() {
  const now = new Date();
  return `tempo-demo:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function getSessions(key) {
  const cached = sessionsByDay.get(key) ?? 0;
  try {
    const saved = Number(window.localStorage.getItem(key));
    return Number.isSafeInteger(saved) && saved >= 0 ? Math.max(saved, cached) : cached;
  } catch {
    return cached;
  }
}

function recordFocus() {
  const key = dayKey();
  const total = getSessions(key) + 1;
  sessionsByDay.set(key, total);
  try {
    window.localStorage.setItem(key, String(total));
  } catch {
    // The session count remains available in this tab.
  }
}

function render() {
  const seconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(seconds / 60);
  const pad = (value) => String(value).padStart(2, "0");
  time.textContent = `${pad(minutes)}:${pad(seconds % 60)}`;
  progress.value = 1 - remaining / durations[mode];
  toggle.textContent = deadline !== null ? "Pause"
    : remaining > 0 && remaining < durations[mode] ? "Resume" : "Start";
  const total = getSessions(dayKey());
  document.querySelector("#focus-sessions").textContent = total;
  document.querySelector("#focus-time").textContent = `${total * 25} min`;
}

function stop() {
  window.clearInterval(ticker);
  ticker = null;
  deadline = null;
}

function tick() {
  remaining = Math.max(0, deadline - performance.now());
  if (remaining === 0) {
    stop();
    if (mode === "focus") recordFocus();
    status.textContent = mode === "focus" ? "Focus session complete." : "Break complete.";
  }
  render();
}

function reset() {
  stop();
  remaining = durations[mode];
  status.textContent = "";
  render();
}

toggle.addEventListener("click", () => {
  if (deadline !== null) {
    tick();
    stop();
    render();
    return;
  }
  if (remaining === 0) reset();
  deadline = performance.now() + remaining;
  ticker = window.setInterval(tick, 100);
  render();
});

document.querySelector("#reset").addEventListener("click", reset);
modes.forEach((button) => button.addEventListener("click", () => {
  if (button.dataset.mode === mode) return;
  mode = button.dataset.mode;
  modes.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
  reset();
}));
window.addEventListener("focus", () => {
  if (deadline === null) render();
});
render();
