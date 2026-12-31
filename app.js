const defaults = {
  studentName: "IND#Z Student",
  weeklyGoal: 24,
  theme: "light",
  subjects: [
    { id: "physics", name: "Physics", color: "#5b67f1", progress: 68 },
    { id: "chemistry", name: "Chemistry", color: "#28b487", progress: 54 },
    { id: "maths", name: "Mathematics", color: "#f29d49", progress: 61 },
  ],
  tasks: [
    { id: "1", title: "Revise Electrostatics notes", subject: "physics", date: "", priority: "High", duration: 60, done: false },
    { id: "2", title: "Organic chemistry MCQs", subject: "chemistry", date: "", priority: "Normal", duration: 45, done: false },
    { id: "3", title: "Practice integration problems", subject: "maths", date: "", priority: "Normal", duration: 50, done: true },
  ],
  sessions: [
    { day: 0, time: "7:00 AM", title: "Physics - Modern", subject: "physics" },
    { day: 1, time: "8:00 AM", title: "Chemistry - Equilibrium", subject: "chemistry" },
    { day: 2, time: "6:30 PM", title: "Mathematics - Calculus", subject: "maths" },
  ],
  studyMinutes: [75, 110, 85, 130, 95, 150, 60],
};

let data = loadData();
let taskFilter = "all";
let timerSeconds = 25 * 60;
let timerInterval = null;

function loadData() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem("indzTrackerData") || "{}") };
  } catch {
    return structuredClone(defaults);
  }
}

function saveData() {
  localStorage.setItem("indzTrackerData", JSON.stringify(data));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]);
}

function subjectById(id) {
  return data.subjects.find(subject => subject.id === id) || data.subjects[0];
}

function todayDate() {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

function renderAll() {
  document.body.classList.toggle("dark", data.theme === "dark");
  document.getElementById("todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  document.getElementById("profileName").textContent = data.studentName;
  document.getElementById("profileAvatar").textContent = data.studentName.split(" ").map(word => word[0]).join("").slice(0,2).toUpperCase();
  document.getElementById("studentName").value = data.studentName;
  document.getElementById("weeklyGoal").value = data.weeklyGoal;
  renderTasks();
  renderStats();
  renderSubjects();
  renderProgress();
  renderTimetable();
  renderAnalytics();
}

function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours}h ${remainder}m` : `${remainder}m`;
}

function renderStats() {
  const done = data.tasks.filter(task => task.done).length;
  const total = data.tasks.length;
  const todayMinutes = data.studyMinutes[data.studyMinutes.length - 1] || 0;
  const weeklyMinutes = data.studyMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const weeklyGoalMinutes = data.weeklyGoal * 60;
  const weeklyPercent = Math.min(100, Math.round(weeklyMinutes / weeklyGoalMinutes * 100));
  const streak = data.studyMinutes.filter(minutes => minutes > 0).length;

  document.getElementById("studyToday").textContent = formatMinutes(todayMinutes);
  document.getElementById("studyChange").textContent = todayMinutes ? "Updated today" : "Start your first session";
  document.getElementById("tasksDone").textContent = `${done} / ${total}`;
  document.getElementById("taskProgress").textContent = total ? `${total - done} task${total - done === 1 ? "" : "s"} remaining` : "No tasks yet";
  document.getElementById("streakCount").textContent = `${streak} day${streak === 1 ? "" : "s"}`;
  document.getElementById("weeklyPercent").textContent = `${weeklyPercent}%`;
  document.getElementById("weeklyText").textContent = `${formatMinutes(weeklyMinutes)} of ${data.weeklyGoal} hours`;
  document.getElementById("taskCount").textContent = total - done;
}

function renderTasks() {
  const filtered = data.tasks.filter(task => taskFilter === "all" || (taskFilter === "done" ? task.done : !task.done));
  document.getElementById("allTasks").innerHTML = filtered.length ? filtered.map(taskTemplate).join("") : '<div class="empty-state">No tasks in this view.</div>';
  document.getElementById("todayTasks").innerHTML = data.tasks.filter(task => !task.done).slice(0, 4).map(taskTemplate).join("") ||
    '<div class="empty-state">All caught up. Add a task to start planning.</div>';
  bindTaskChecks();
}

function taskTemplate(task) {
  const subject = subjectById(task.subject);
  return `<div class="task-row ${task.done ? "done" : ""}" data-task-id="${escapeHtml(task.id)}">
    <button class="task-check" aria-label="${task.done ? "Mark active" : "Mark complete"}">${task.done ? "✓" : ""}</button>
    <div><span class="task-name">${escapeHtml(task.title)}</span><span class="task-meta">${escapeHtml(subject.name)} · ${task.duration} min${task.date ? ` · ${escapeHtml(task.date)}` : ""}</span></div>
    <span class="priority ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
  </div>`;
}

function bindTaskChecks() {
  document.querySelectorAll(".task-row").forEach(row => {
    row.querySelector(".task-check").addEventListener("click", () => {
      const task = data.tasks.find(item => item.id === row.dataset.taskId);
      if (!task) return;
      task.done = !task.done;
      saveData();
      renderAll();
      showToast(task.done ? "Task completed" : "Task reopened");
    });
  });
}

function renderSubjects() {
  document.getElementById("subjectGrid").innerHTML = data.subjects.map(subject => `
    <article class="subject-card">
      <div class="subject-card-head"><div class="subject-dot" style="background:${subject.color}">${escapeHtml(subject.name[0])}</div><div><h3>${escapeHtml(subject.name)}</h3><p>${subject.progress}% complete</p></div></div>
      <div class="progress-track" style="margin-top:28px"><div class="progress-fill" style="width:${subject.progress}%;background:${subject.color}"></div></div>
    </article>`).join("");

  const subjectSelect = document.getElementById("taskSubject");
  subjectSelect.innerHTML = data.subjects.map(subject => `<option value="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}</option>`).join("");
}

function renderProgress() {
  document.getElementById("subjectProgress").innerHTML = data.subjects.map(subject => `
    <div class="progress-item">
      <div class="progress-label"><span>${escapeHtml(subject.name)}</span><span>${subject.progress}%</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${subject.progress}%;background:${subject.color}"></div></div>
    </div>`).join("");
}

function renderTimetable() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  document.getElementById("timetableGrid").innerHTML = days.map((day, index) => {
    const sessions = data.sessions.filter(session => Number(session.day) === index);
    return `<div class="day-column"><h3>${day}</h3>${sessions.map(session => {
      const subject = subjectById(session.subject);
      return `<div class="session-card" style="border-left-color:${subject.color}"><strong>${escapeHtml(session.title)}</strong><span>${escapeHtml(session.time)}</span></div>`;
    }).join("")}</div>`;
  }).join("");

  const next = data.sessions[0];
  document.getElementById("upNext").innerHTML = next ? `
    <div class="schedule-item"><div class="schedule-time">${escapeHtml(next.time)}</div><div><strong>${escapeHtml(next.title)}</strong><small>${["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][next.day]}</small></div></div>` :
    '<div class="empty-state">No sessions scheduled.</div>';
}

function renderAnalytics() {
  const range = Number(document.getElementById("analyticsRange").value || 7);
  const values = data.studyMinutes.slice(-range);
  const max = Math.max(...values, 60);
  document.getElementById("studyChart").innerHTML = values.map((minutes, index) => `
    <div class="bar-item"><div class="bar" title="${formatMinutes(minutes)}" style="height:${Math.round(minutes / max * 90)}%"></div><small>${range === 7 ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][index] || "" : index + 1}</small></div>`).join("");
  const done = data.tasks.filter(task => task.done).length;
  const percent = data.tasks.length ? Math.round(done / data.tasks.length * 100) : 0;
  document.getElementById("completionValue").textContent = `${percent}%`;
  document.getElementById("completionRing").style.background = `conic-gradient(var(--accent) ${percent}%, #edf1f6 0)`;
}

function openView(viewName) {
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === viewName));
  document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
  document.getElementById(`${viewName}View`).classList.add("active");
  const titles = { dashboard:"Good morning", tasks:"Tasks", subjects:"Subjects", timetable:"Timetable", analytics:"Analytics", settings:"Settings" };
  document.getElementById("viewTitle").textContent = titles[viewName];
  document.getElementById("sidebar").classList.remove("open");
  if (viewName === "analytics") renderAnalytics();
}

function openTaskModal() {
  document.getElementById("modalBackdrop").hidden = false;
  document.getElementById("taskTitle").value = "";
  document.getElementById("taskDate").value = todayDate();
  document.getElementById("taskDuration").value = 60;
  document.getElementById("taskTitle").focus();
}

function closeTaskModal() {
  document.getElementById("modalBackdrop").hidden = true;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function updateTimer() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  document.getElementById("timerText").textContent = `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
  const elapsed = (25 * 60 - timerSeconds) / (25 * 60) * 360;
  document.getElementById("timerRing").style.background = `conic-gradient(var(--accent) ${elapsed}deg, #edf0f7 0deg)`;
}

function toggleTimer() {
  const button = document.getElementById("timerToggle");
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
    button.textContent = "Resume";
    document.getElementById("timerStatus").textContent = "Paused";
    return;
  }
  button.textContent = "Pause";
  document.getElementById("timerStatus").textContent = "Focusing";
  timerInterval = window.setInterval(() => {
    timerSeconds--;
    updateTimer();
    if (timerSeconds <= 0) {
      window.clearInterval(timerInterval);
      timerInterval = null;
      button.textContent = "Start";
      document.getElementById("timerStatus").textContent = "Session complete";
      const todayIndex = data.studyMinutes.length - 1;
      data.studyMinutes[todayIndex] = (data.studyMinutes[todayIndex] || 0) + 25;
      saveData();
      renderAll();
      showToast("Focus session complete");
    }
  }, 1000);
}

document.querySelectorAll(".nav-item").forEach(item => item.addEventListener("click", () => openView(item.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => openView(button.dataset.go)));
document.querySelectorAll("[data-open-task]").forEach(button => button.addEventListener("click", openTaskModal));
document.getElementById("quickAdd").addEventListener("click", openTaskModal);
document.getElementById("modalClose").addEventListener("click", closeTaskModal);
document.getElementById("modalCancel").addEventListener("click", closeTaskModal);
document.getElementById("modalBackdrop").addEventListener("click", event => { if (event.target.id === "modalBackdrop") closeTaskModal(); });
document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.add("open"));
document.getElementById("sidebarClose").addEventListener("click", () => document.getElementById("sidebar").classList.remove("open"));
document.getElementById("themeButton").addEventListener("click", () => {
  data.theme = data.theme === "dark" ? "light" : "dark";
  saveData();
  renderAll();
});
document.getElementById("taskFilters").addEventListener("click", event => {
  if (!event.target.dataset.filter) return;
  taskFilter = event.target.dataset.filter;
  document.querySelectorAll("#taskFilters button").forEach(button => button.classList.toggle("active", button === event.target));
  renderTasks();
});
document.getElementById("taskForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = document.getElementById("taskTitle").value.trim();
  if (!title) return;
  data.tasks.unshift({
    id: String(Date.now()),
    title,
    subject: document.getElementById("taskSubject").value,
    date: document.getElementById("taskDate").value,
    priority: document.getElementById("taskPriority").value,
    duration: Number(document.getElementById("taskDuration").value) || 60,
    done: false,
  });
  saveData();
  closeTaskModal();
  renderAll();
  showToast("Task added");
});

document.getElementById("timerToggle").addEventListener("click", toggleTimer);
document.getElementById("timerReset").addEventListener("click", () => {
  if (timerInterval) window.clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 25 * 60;
  document.getElementById("timerToggle").textContent = "Start";
  document.getElementById("timerStatus").textContent = "Ready";
  updateTimer();
});
document.getElementById("analyticsRange").addEventListener("change", renderAnalytics);

document.getElementById("studentName").addEventListener("change", event => {
  data.studentName = event.target.value.trim() || "IND#Z Student";
  saveData();
  renderAll();
  showToast("Profile updated");
});
document.getElementById("weeklyGoal").addEventListener("change", event => {
  data.weeklyGoal = Math.max(1, Number(event.target.value) || 24);
  saveData();
  renderAll();
  showToast("Weekly goal updated");
});

document.getElementById("addSubject").addEventListener("click", () => {
  const name = window.prompt("Subject name");
  if (!name || !name.trim()) return;
  const id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now();
  data.subjects.push({ id, name: name.trim(), color: "#9565df", progress: 0 });
  saveData();
  renderAll();
  showToast("Subject added");
});

document.getElementById("addSession").addEventListener("click", () => {
  if (!data.subjects.length) return;
  const title = window.prompt("Session title");
  if (!title || !title.trim()) return;
  const day = window.prompt("Day (1 = Monday, 7 = Sunday)", "1");
  const dayIndex = Math.max(0, Math.min(6, Number(day) - 1));
  const time = window.prompt("Time", "6:00 PM") || "6:00 PM";
  data.sessions.push({ day: dayIndex, time, title: title.trim(), subject: data.subjects[0].id });
  saveData();
  renderAll();
  showToast("Session scheduled");
});

document.getElementById("exportData").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "indz-tracker-backup.json";
  link.click();
  URL.revokeObjectURL(url);
  showToast("Backup exported");
});
document.getElementById("importData").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!imported.subjects || !imported.tasks || !imported.sessions) throw new Error("Invalid backup");
    data = { ...defaults, ...imported };
    saveData();
    renderAll();
    showToast("Backup imported");
  } catch {
    showToast("Could not import backup");
  }
  event.target.value = "";
});

renderAll();
updateTimer();
