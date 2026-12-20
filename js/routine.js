
import { AuroraDB } from "./database.js";

const RoutineModule = {
  container: null,

  async init(container) {
    this.container = container;
    await AuroraDB.open();
    this.render();
    await this.loadTasks();
    this.bindEvents();
  },

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[c]);
  },

  render() {
    this.container.innerHTML = `
      <section class="animate-in">
        <h2>Daily Planner</h2>
        <p class="stat-label">Plan your day. Complete your goals.</p>

        <div class="dashboard-grid" style="margin-top:20px;">
          <div class="glass-card stat-card">
            <span class="stat-label">TOTAL TASKS</span>
            <strong class="stat-value" id="routine-total">0</strong>
          </div>
          <div class="glass-card stat-card">
            <span class="stat-label">COMPLETED</span>
            <strong class="stat-value" id="routine-completed">0</strong>
          </div>
        </div>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Add New Task</h3>
          <form id="routine-form" style="margin-top:14px;">
            <label class="stat-label">Task Name</label>
            <input class="form-control" name="title"
              maxlength="120" placeholder="What do you need to do?" required>

            <label class="stat-label">Date</label>
            <input class="form-control" name="date" type="date" required>

            <label class="stat-label">Priority</label>
            <select class="form-control" name="priority">
              <option value="Low">Low</option>
              <option value="Medium" selected>Medium</option>
              <option value="High">High</option>
            </select>

            <button class="btn btn-primary" style="margin-top:14px;">
              + Add Task
            </button>
          </form>
        </div>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Your Tasks</h3>
          <div id="routine-list" style="margin-top:14px;"></div>
        </div>

        <p id="routine-message" class="stat-label"
          role="status" aria-live="polite"></p>
      </section>
    `;

    this.container.querySelector('[name="date"]').value =
      new Date().toLocaleDateString("en-CA");
  },

  async loadTasks() {
    const tasks = await AuroraDB.getAll("tasks");
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;

    this.container.querySelector("#routine-total").textContent = total;
    this.container.querySelector("#routine-completed").textContent = completed;

    const list = this.container.querySelector("#routine-list");

    list.innerHTML = tasks.length
      ? tasks.sort((a, b) => a.date.localeCompare(b.date)).map(task => `
        <div style="padding:14px 0;border-bottom:1px solid var(--border-glass);">
          <div style="display:flex;gap:10px;align-items:center;">
            <input type="checkbox" data-toggle-task="${this.escape(task.id)}"
              ${task.completed ? "checked" : ""}>
            <strong style="${task.completed ? "text-decoration:line-through;opacity:.6;" : ""}">
              ${this.escape(task.title)}
            </strong>
          </div>
          <p class="stat-label" style="margin:6px 0 8px 28px;">
            ${this.escape(task.date)} · ${this.escape(task.priority)} Priority
          </p>
          <button class="btn btn-danger" type="button"
            data-delete-task="${this.escape(task.id)}">Delete</button>
        </div>
      `).join("")
      : '<p class="stat-label">No tasks yet. Add your first task.</p>';
  },

  bindEvents() {
    this.container.addEventListener("submit", async event => {
      if (event.target.id !== "routine-form") return;
      event.preventDefault();

      const form = event.target;
      const title = form.elements.title.value.trim();
      const date = form.elements.date.value;
      const priority = form.elements.priority.value;

      if (!title || !date) return;

      await AuroraDB.add("tasks", {
        id: crypto.randomUUID(),
        title,
        date,
        priority,
        completed: false,
        createdAt: new Date().toISOString()
      });

      form.reset();
      form.elements.date.value = new Date().toLocaleDateString("en-CA");
      form.elements.priority.value = "Medium";

      this.message("Task added successfully.");
      await this.loadTasks();
    });

    this.container.addEventListener("change", async event => {
      const checkbox = event.target.closest("[data-toggle-task]");
      if (!checkbox) return;

      const id = checkbox.dataset.toggleTask;
      const tasks = await AuroraDB.getAll("tasks");
      const task = tasks.find(t => t.id === id);
      if (!task) return;

      task.completed = checkbox.checked;
      await AuroraDB.put("tasks", task);
      await this.loadTasks();
    });

    this.container.addEventListener("click", async event => {
      const button = event.target.closest("[data-delete-task]");
      if (!button) return;

      if (!confirm("Delete this task?")) return;

      await AuroraDB.delete("tasks", button.dataset.deleteTask);
      this.message("Task deleted.");
      await this.loadTasks();
    });
  },

  message(text) {
    const element = this.container.querySelector("#routine-message");
    if (element) element.textContent = text;
  }
};

export { RoutineModule };
