
/* =====================================
   MIDNIGHT AURORA OS
   MAIN APPLICATION
   ===================================== */

const App = {
  init() {
    this.root = document.getElementById("app");

    if (!this.root) {
      console.error("App root element not found.");
      return;
    }

    this.render();
    this.updateDate();
    console.info("Midnight Aurora OS initialized.");
  },

  render() {
    this.root.innerHTML = `
      <div class="app-layout">

        <main class="main-content">
          <div class="page-container">

            <header class="topbar">
              <div>
                <h1>Midnight Aurora OS</h1>
                <p class="stat-label">
                  Personal Study & Life Management
                </p>
              </div>

              <div class="badge badge-success">
                System Ready
              </div>
            </header>

            <section class="glass-card animate-in">

              <p class="stat-label">WELCOME TO YOUR WORKSPACE</p>

              <h2 style="margin: 12px 0;">
                Your journey starts here.
              </h2>

              <p class="stat-label" id="current-date">
                Loading date...
              </p>

              <div class="divider"></div>

              <h3>Midnight Aurora OS</h3>

              <p class="stat-label" style="margin-top: 8px;">
                Your personal study and life management
                workspace is initialized.
              </p>

            </section>

            <footer style="
              text-align:center;
              margin-top:30px;
              color:var(--text-secondary);
              font-size:12px;
            ">
              MIDNIGHT AURORA OS · LOCAL WORKSPACE
            </footer>

          </div>
        </main>

      </div>
    `;
  },

  updateDate() {
    const dateElement = document.getElementById("current-date");

    if (!dateElement) return;

    dateElement.textContent = new Intl.DateTimeFormat(
      "en-IN",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }
    ).format(new Date());
  }
};

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
