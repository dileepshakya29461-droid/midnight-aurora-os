
import { AuroraDB } from "./database.js";

const ChaptersModule = {
  container: null,

  async init(container) {
    this.container = container;
    await AuroraDB.open();
    this.render();
    await this.loadData();
    this.bindEvents();
  },

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]);
  },

  render() {
    this.container.innerHTML = `
      <section class="animate-in">
        <h2>Chapters & Topics</h2>
        <p class="stat-label">Organize your complete syllabus.</p>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Add Chapter</h3>
          <form id="chapter-form">
            <label class="stat-label">Select Subject</label>
            <select id="chapter-subject" class="form-control" required>
              <option value="">Loading subjects...</option>
            </select>

            <label class="stat-label">Chapter Name</label>
            <input id="chapter-name" class="form-control"
              maxlength="100" placeholder="Enter chapter name" required>

            <button class="btn btn-primary" style="margin-top:14px;">
              + Add Chapter
            </button>
          </form>
        </div>

        <div class="glass-card" style="margin-top:20px;">
          <h3>Your Chapters</h3>
          <div id="chapter-list" style="margin-top:14px;"></div>
        </div>

        <p id="chapter-message" class="stat-label"
          role="status" aria-live="polite"></p>
      </section>
    `;
  },

  async loadData() {
    const subjects = await AuroraDB.getAll("subjects");
    const chapters = await AuroraDB.getAll("chapters");
    const topics = await AuroraDB.getAll("topics");

    const select = this.container.querySelector("#chapter-subject");
    select.innerHTML = subjects.length
      ? '<option value="">Select subject</option>' +
        subjects.map(s => `<option value="${this.escape(s.id)}">${this.escape(s.name)}</option>`).join("")
      : '<option value="">First add a subject</option>';

    const list = this.container.querySelector("#chapter-list");

    list.innerHTML = chapters.length
      ? chapters.map(ch => {
          const subject = subjects.find(s => s.id === ch.subjectId);
          const chapterTopics = topics.filter(t => t.chapterId === ch.id);

          return `
            <div style="padding:16px 0;border-bottom:1px solid var(--border-glass);">
              <strong>${this.escape(ch.name)}</strong>
              <p class="stat-label">Subject: ${this.escape(subject?.name || "Unknown")}</p>

              <form data-topic-form="${this.escape(ch.id)}" style="margin-top:12px;">
                <input class="form-control" name="topicName"
                  maxlength="100" placeholder="Enter topic name" required>
                <button class="btn btn-primary" style="margin-top:8px;">
                  + Add Topic
                </button>
              </form>

              <div style="margin-top:12px;">
                ${chapterTopics.length
                  ? chapterTopics.map(t => `
                    <div style="padding:8px 0;display:flex;justify-content:space-between;gap:8px;">
                      <span>${this.escape(t.name)}</span>
                      <button class="btn btn-danger" type="button"
                        data-delete-topic="${this.escape(t.id)}">Delete</button>
                    </div>
                  `).join("")
                  : '<p class="stat-label">No topics yet.</p>'}
              </div>

              <button class="btn btn-danger" type="button"
                data-delete-chapter="${this.escape(ch.id)}"
                style="margin-top:12px;">Delete Chapter</button>
            </div>
          `;
        }).join("")
      : '<p class="stat-label">No chapters added yet.</p>';
  },

  bindEvents() {
    this.container.addEventListener("submit", async event => {
      if (event.target.id === "chapter-form") {
        event.preventDefault();

        const subjectId = this.container.querySelector("#chapter-subject").value;
        const name = this.container.querySelector("#chapter-name").value.trim();

        if (!subjectId || !name) return;

        await AuroraDB.add("chapters", {
          id: crypto.randomUUID(),
          subjectId,
          name,
          createdAt: new Date().toISOString()
        });

        event.target.reset();
        this.message("Chapter added successfully.");
        await this.loadData();
      }

      if (event.target.matches("[data-topic-form]")) {
        event.preventDefault();

        const chapterId = event.target.dataset.topicForm;
        const name = event.target.elements.topicName.value.trim();

        if (!name) return;

        await AuroraDB.add("topics", {
          id: crypto.randomUUID(),
          chapterId,
          name,
          completed: false,
          createdAt: new Date().toISOString()
        });

        this.message("Topic added successfully.");
        await this.loadData();
      }
    });

    this.container.addEventListener("click", async event => {
      const chapterButton = event.target.closest("[data-delete-chapter]");
      const topicButton = event.target.closest("[data-delete-topic]");

      if (chapterButton) {
        const id = chapterButton.dataset.deleteChapter;
        if (!confirm("Delete this chapter and its topics?")) return;

        const topics = await AuroraDB.getAll("topics");
        for (const topic of topics) {
          if (topic.chapterId === id) {
            await AuroraDB.delete("topics", topic.id);
          }
        }

        await AuroraDB.delete("chapters", id);
        this.message("Chapter deleted.");
        await this.loadData();
      }

      if (topicButton) {
        const id = topicButton.dataset.deleteTopic;
        if (!confirm("Delete this topic?")) return;

        await AuroraDB.delete("topics", id);
        this.message("Topic deleted.");
        await this.loadData();
      }
    });
  },

  message(text) {
    const element = this.container.querySelector("#chapter-message");
    if (element) element.textContent = text;
  }
};

export { ChaptersModule };
