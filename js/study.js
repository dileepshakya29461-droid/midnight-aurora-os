import { AuroraDB } from "./database.js";

const StudyModule = {
  container: null,

  async init(container) {
    this.container = container;

    if (!this.container) {
      console.error("Study module container not found.");
      return;
    }

    await AuroraDB.open();
    this.render();
    await this.loadData();
    this.bindEvents();
  },

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  },

  render() {
    this.container.innerHTML = `
      <section class="animate-in">
        <div style="margin-bottom:24px;">
          <p class="stat-label">LEARN • TRACK • IMPROVE</p>
          <h2 style="margin:8px 0;">Study Management</h2>
          <p class="stat-label">
            Manage your exams and subjects in one place.
          </p>
        </div>

        <div class="dashboard-grid" style="
          display:grid;
          grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
          gap:14px;
          margin-bottom:22px;
        ">
          <div class="glass-card stat-card">
            <span class="stat-label">TOTAL EXAMS</span>
            <strong class="stat-value" id="study-exam-count">0</strong>
          </div>

          <div class="glass-card stat-card">
            <span class="stat-label">TOTAL SUBJECTS</span>
            <strong class="stat-value" id="study-subject-count">0</strong>
          </div>
        </div>

        <div class="glass-card" style="margin-bottom:20px;">
          <h3>Add New Exam</h3>

          <form id="exam-form" style="margin-top:16px;">
            <label class="stat-label" for="exam-name">Exam name</label>
            <input
              class="form-control"
              id="exam-name"
              type="text"
              placeholder="e.g. SSC CGL 2027"
              maxlength="80"
              required
            >

            <label class="stat-label" for="exam-date"
              style="display:block;margin-top:14px;">
              Target date
            </label>
            <input
              class="form-control"
              id="exam-date"
              type="date"
              required
            >

            <button class="btn btn-primary" type="submit"
              style="margin-top:16px;">
              + Add Exam
            </button>
          </form>
        </div>

        <div class="glass-card">
          <h3>Your Exams</h3>
          <div id="exam-list" style="margin-top:16px;">
            <p class="stat-label">Loading exams...</p>
          </div>
        </div>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Add Subject</h3>

          <form id="subject-form" style="margin-top:16px;">
            <label class="stat-label" for="subject-exam">
              Select exam
            </label>
            <select class="form-control" id="subject-exam" required>
              <option value="">First add an exam</option>
            </select>

            <label class="stat-label" for="subject-name"
              style="display:block;margin-top:14px;">
              Subject name
            </label>
            <input
              class="form-control"
              id="subject-name"
              type="text"
              placeholder="e.g. Mathematics"
              maxlength="80"
              required
            >

            <button class="btn btn-primary" type="submit"
              style="margin-top:16px;">
              + Add Subject
            </button>
          </form>
        </div>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Your Subjects</h3>
          <div id="subject-list" style="margin-top:16px;">
            <p class="stat-label">Loading subjects...</p>
          </div>
        </div>

        <p id="study-message" class="stat-label"
          role="status" aria-live="polite"
          style="margin-top:16px;"></p>
      </section>
    `;
  },

  async loadData() {
    const exams = await AuroraDB.getAll("exams");
    const subjects = await AuroraDB.getAll("subjects");

    document.getElementById("study-exam-count").textContent =
      exams.length;

    document.getElementById("study-subject-count").textContent =
      subjects.length;

    const examSelect = document.getElementById("subject-exam");

    examSelect.innerHTML = exams.length
      ? `<option value="">Select an exam</option>` +
        exams.map(exam => `
          <option value="${this.escape(exam.id)}">
            ${this.escape(exam.name)}
          </option>
        `).join("")
      : `<option value="">First add an exam</option>`;

    const examList = document.getElementById("exam-list");

    examList.innerHTML = exams.length
      ? exams.map(exam => {
          const date = new Date(exam.targetDate + "T00:00:00");
          const dateText = Number.isNaN(date.getTime())
            ? "Date not set"
            : date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
              });

          return `
            <div style="
              padding:14px 0;
              border-bottom:1px solid var(--border-glass);
            ">
              <strong>${this.escape(exam.name)}</strong>
              <p class="stat-label" style="margin-top:6px;">
                Target: ${this.escape(dateText)}
              </p>
              <button class="btn btn-danger"
                data-delete-exam="${this.escape(exam.id)}"
                style="margin-top:10px;">
                Delete Exam
              </button>
            </div>
          `;
        }).join("")
      : `<p class="stat-label">No exams added yet.</p>`;

    const subjectList = document.getElementById("subject-list");

    subjectList.innerHTML = subjects.length
      ? subjects.map(subject => {
          const exam = exams.find(item => item.id === subject.examId);

          return `
            <div style="
              padding:14px 0;
              border-bottom:1px solid var(--border-glass);
            ">
              <strong>${this.escape(subject.name)}</strong>
              <p class="stat-label" style="margin-top:6px;">
                Exam: ${this.escape(exam?.name || "Unknown exam")}
              </p>
              <button class="btn btn-danger"
                data-delete-subject="${this.escape(subject.id)}"
                style="margin-top:10px;">
                Delete Subject
              </button>
            </div>
          `;
        }).join("")
      : `<p class="stat-label">No subjects added yet.</p>`;
  },

  bindEvents() {
    this.container.addEventListener("submit", async event => {
      if (event.target.id === "exam-form") {
        event.preventDefault();

        const name = document.getElementById("exam-name").value.trim();
        const targetDate = document.getElementById("exam-date").value;

        if (!name || !targetDate) return;

        await AuroraDB.add("exams", {
          id: crypto.randomUUID(),
          name,
          targetDate,
          createdAt: new Date().toISOString()
        });

        event.target.reset();
        this.message("Exam added successfully.");
        await this.loadData();
      }

      if (event.target.id === "subject-form") {
        event.preventDefault();

        const examId = document.getElementById("subject-exam").value;
        const name = document.getElementById("subject-name").value.trim();

        if (!examId || !name) {
          this.message("Please select an exam and enter a subject.");
          return;
        }

        await AuroraDB.add("subjects", {
          id: crypto.randomUUID(),
          examId,
          name,
          createdAt: new Date().toISOString()
        });

        event.target.reset();
        this.message("Subject added successfully.");
        await this.loadData();
      }
    });

    this.container.addEventListener("click", async event => {
      const examButton = event.target.closest("[data-delete-exam]");
      const subjectButton = event.target.closest("[data-delete-subject]");

      if (examButton) {
        const id = examButton.dataset.deleteExam;

        if (!confirm("Delete this exam and its subjects?")) return;

        const subjects = await AuroraDB.getAll("subjects");

        for (const subject of subjects) {
          if (subject.examId === id) {
            await AuroraDB.delete("subjects", subject.id);
          }
        }

        await AuroraDB.delete("exams", id);
        this.message("Exam deleted.");
        await this.loadData();
      }

      if (subjectButton) {
        const id = subjectButton.dataset.deleteSubject;

        if (!confirm("Delete this subject?")) return;

        await AuroraDB.delete("subjects", id);
        this.message("Subject deleted.");
        await this.loadData();
      }
    });
  },

  message(text) {
    const element = document.getElementById("study-message");
    if (element) element.textContent = text;
  }
};

export { StudyModule };
