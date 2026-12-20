import { AuroraDB } from "./database.js";
import { StudyModule } from "./study.js";
import { ChaptersModule } from "./chapters.js";
import { RoutineModule } from "./routine.js";

const App = {
  root: null,
  currentPage: "dashboard",

  pages: [
    { id: "dashboard", icon: "⌂", label: "Dashboard" },
    { id: "study", icon: "📚", label: "Study Management" },
    { id: "chapters", icon: "📖", label: "Chapters & Topics" },
    { id: "routine", icon: "✓", label: "Daily Planner" }
  ],

  async init() {
    this.root = document.getElementById("app");

    if (!this.root) {
      console.error("App root not found.");
      return;
    }

    this.renderShell();
    this.updateDate();
    this.bindNavigation();

    try {
      await AuroraDB.open();

      const status = document.getElementById("system-status");
      status.textContent = "● System Online";
      status.className = "badge badge-success";

      await this.navigate("dashboard");
      console.info("Midnight Aurora OS initialized.");
    } catch (error) {
      console.error("Initialization failed:", error);

      const status = document.getElementById("system-status");
      status.textContent = "Database Error";
      status.className = "badge badge-warning";

      document.getElementById("view-root").innerHTML = `
        <div class="glass-card">
          <h2>Database unavailable</h2>
          <p class="stat-label">
            Browser storage could not be opened.
            Please check storage permissions and reload.
          </p>
        </div>
      `;
    }
  },

  renderShell() {
    const navigation = this.pages.map(page => `
      <button
        type="button"
        class="nav-item"
        data-page="${page.id}"
      >
        <span>${page.icon}</span>
        <span>${page.label}</span>
      </button>
    `).join("");

    this.root.innerHTML = `
      <div class="app-layout">

        <aside class="sidebar">
          <div style="margin-bottom:34px;">
            <div style="
              font-size:25px;
              font-weight:800;
              letter-spacing:-1px;
              background:linear-gradient(90deg,#986BFF,#32D9F2);
              -webkit-background-clip:text;
              color:transparent;
            ">
              MIDNIGHT
            </div>

            <div style="
              font-size:12px;
              letter-spacing:4px;
              color:var(--text-secondary);
            ">
              AURORA OS
            </div>
          </div>

          <p class="stat-label" style="margin-bottom:12px;">
            WORKSPACE
          </p>

          <nav>${navigation}</nav>

          <div style="
            position:absolute;
            bottom:24px;
            left:16px;
            right:16px;
          ">
            <div class="glass-card" style="padding:14px;">
              <p class="stat-label">YOUR PERSONAL SPACE</p>
              <strong style="font-size:13px;">Stay Consistent ✦</strong>
            </div>
          </div>
        </aside>

        <main class="main-content">

          <header class="mobile-header">
            <strong>✦ MIDNIGHT AURORA</strong>
            <span id="mobile-status" class="badge badge-success">
              Online
            </span>
          </header>

          <div class="page-container">

            <header class="topbar">
              <div>
                <p class="stat-label">PERSONAL STUDY & LIFE MANAGEMENT</p>
                <h1 style="margin-top:5px;">Midnight Aurora OS</h1>
                <p id="current-date" class="stat-label"></p>
              </div>

              <div
                id="system-status"
                class="badge badge-warning"
                role="status"
              >
                Connecting...
              </div>
            </header>

            <div id="view-root"></div>

            <footer style="
              text-align:center;
              margin-top:35px;
              padding-bottom:20px;
              color:var(--text-secondary);
              font-size:11px;
              letter-spacing:1px;
            ">
              MIDNIGHT AURORA OS · OFFLINE WORKSPACE
            </footer>

          </div>
        </main>

        <nav class="bottom-navigation">
          ${navigation}
        </nav>

      </div>
    `;
  },

  bindNavigation() {
    this.root.addEventListener("click", event => {
      const button = event.target.closest("[data-page]");
      if (!button) return;

      this.navigate(button.dataset.page);
    });
  },

  async navigate(page) {
    const allowedPages = this.pages.map(item => item.id);

    if (!allowedPages.includes(page)) return;

    this.currentPage = page;

    this.root.querySelectorAll("[data-page]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === page
      );
    });

    const view = document.getElementById("view-root");

    // A fresh container prevents old module event listeners
    // from remaining active after navigation.
    const container = document.createElement("div");
    container.id = "active-page";
    view.replaceChildren(container);

    try {
      if (page === "dashboard") {
        await this.renderDashboard(container);
      }

      if (page === "study") {
        await StudyModule.init(container);
      }

      if (page === "chapters") {
        await ChaptersModule.init(container);
      }

      if (page === "routine") {
        await RoutineModule.init(container);
      }
    } catch (error) {
      console.error("Page loading failed:", error);

      container.innerHTML = `
        <div class="glass-card">
          <h2>Unable to load this page</h2>
          <p class="stat-label">
            ${this.escape(error.message)}
          </p>
          <button class="btn btn-primary"
            data-page="dashboard"
            style="margin-top:15px;">
            Back to Dashboard
          </button>
        </div>
      `;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  async renderDashboard(container) {
    const [
      exams,
      subjects,
      chapters,
      topics,
      tasks,
      sessions,
      habits,
      goals
    ] = await Promise.all([
      AuroraDB.getAll("exams"),
      AuroraDB.getAll("subjects"),
      AuroraDB.getAll("chapters"),
      AuroraDB.getAll("topics"),
      AuroraDB.getAll("tasks"),
      AuroraDB.getAll("studySessions"),
      AuroraDB.getAll("habits"),
      AuroraDB.getAll("goals")
    ]);

    const today = new Date().toLocaleDateString("en-CA");

    const todayTasks = tasks.filter(task => task.date === today);
    const completedTasks = tasks.filter(task => task.completed);
    const completedTopics = topics.filter(topic => topic.completed);

    const todayCompleted = todayTasks.filter(task => task.completed);

    const progress = topics.length
      ? Math.round((completedTopics.length / topics.length) * 100)
      : 0;

    container.innerHTML = `
      <section class="animate-in">

        <div style="margin-bottom:24px;">
          <p class="stat-label">YOUR PERSONAL COMMAND CENTER</p>
          <h2 style="font-size:27px;margin:8px 0;">
            Welcome Back ✦
          </h2>
          <p class="stat-label">
            Every small step takes you closer to your goal.
          </p>
        </div>

        <div class="dashboard-grid">

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">TOTAL EXAMS</span>
            <strong class="stat-value">${exams.length}</strong>
            <span class="stat-label">Your exam targets</span>
          </div>

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">SUBJECTS</span>
            <strong class="stat-value">${subjects.length}</strong>
            <span class="stat-label">Subjects added</span>
          </div>

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">CHAPTERS</span>
            <strong class="stat-value">${chapters.length}</strong>
            <span class="stat-label">Syllabus chapters</span>
          </div>

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">TOTAL TOPICS</span>
            <strong class="stat-value">${topics.length}</strong>
            <span class="stat-label">Topics in syllabus</span>
          </div>

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">TASKS COMPLETED</span>
            <strong class="stat-value">${completedTasks.length}</strong>
            <span class="stat-label">Out of ${tasks.length} tasks</span>
          </div>

          <div class="glass-card stat-card grid-third">
            <span class="stat-label">STUDY SESSIONS</span>
            <strong class="stat-value">${sessions.length}</strong>
            <span class="stat-label">Recorded sessions</span>
          </div>

        </div>

        <div class="glass-card" style="margin-top:20px;">
          <p class="stat-label">SYLLABUS PROGRESS</p>

          <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            margin:10px 0;
          ">
            <strong>Topic Completion</strong>
            <strong style="color:var(--accent-secondary);">
              ${progress}%
            </strong>
          </div>

          <div class="progress-track">
            <div class="progress-fill"
              style="width:${progress}%;">
            </div>
          </div>

          <p class="stat-label" style="margin-top:10px;">
            ${completedTopics.length} of ${topics.length} topics completed
          </p>
        </div>

        <div class="dashboard-grid" style="margin-top:20px;">

          <div class="glass-card grid-half">
            <p class="stat-label">TODAY'S TASKS</p>
            <h2 style="margin:8px 0;">
              ${todayCompleted.length} / ${todayTasks.length}
            </h2>
            <p class="stat-label">Tasks completed today</p>

            <button class="btn btn-primary"
              data-page="routine"
              style="margin-top:16px;">
              Open Daily Planner →
            </button>
          </div>

          <div class="glass-card grid-half">
            <p class="stat-label">YOUR STUDY WORKSPACE</p>
            <h2 style="margin:8px 0;">
              ${habits.length} Habits · ${goals.length} Goals
            </h2>
            <p class="stat-label">
              Your personal growth starts with consistency.
            </p>

            <button class="btn btn-primary"
              data-page="study"
              style="margin-top:16px;">
              Open Study Management →
            </button>
          </div>

        </div>

        <div class="glass-card" style="margin-top:20px;">
          <p class="stat-label">QUICK ACCESS</p>
          <h3 style="margin:8px 0 16px;">
            What would you like to work on?
          </h3>

          <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
            gap:12px;
          ">
            <button class="btn btn-primary" data-page="study">
              📚 Study
            </button>

            <button class="btn btn-primary" data-page="chapters">
              📖 Syllabus
            </button>

            <button class="btn btn-primary" data-page="routine">
              ✓ Daily Tasks
            </button>
          </div>
        </div>

      </section>
    `;
  },

  updateDate() {
    const element = document.getElementById("current-date");
    if (!element) return;

    element.textContent = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(new Date());
  },

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }
};

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("../service-worker.js")
      .then(() => console.log("Offline mode enabled."))
      .catch(error => console.error("Service Worker Error:", error));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
