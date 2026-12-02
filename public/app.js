const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");

function closeMenu() {
  if (!menuToggle || !primaryNav) return;

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
  primaryNav.classList.remove("is-open");
}

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
}

const accountStatus = document.querySelector("#account-status");
const accountForms = document.querySelector("#account-forms");
const signedInPanel = document.querySelector("#signed-in-panel");
const signedInUsername = document.querySelector("#signed-in-username");
let currentUsername = null;

function setAccountStatus(message, isError = false) {
  if (!accountStatus) return;
  accountStatus.textContent = message;
  accountStatus.dataset.error = String(isError);
}

function showAccount(username, role = null) {
  if (!accountForms || !signedInPanel || !signedInUsername) return;
  currentUsername = username;
  accountForms.hidden = true;
  signedInPanel.hidden = false;
  signedInUsername.textContent = username;
  const teacherLink = document.querySelector("#teacher-tools-link");
  if (teacherLink) teacherLink.hidden = !["teacher", "admin"].includes(role);
  updateQuizButtonLabels();
  loadAttemptHistory();
  loadPlayerAssignments();
}

function showAccountForms() {
  if (!accountForms || !signedInPanel) return;
  currentUsername = null;
  accountForms.hidden = false;
  signedInPanel.hidden = true;
  const attemptHistory = document.querySelector("#attempt-history");
  if (attemptHistory) attemptHistory.hidden = true;
  const teacherLink = document.querySelector("#teacher-tools-link");
  if (teacherLink) teacherLink.hidden = true;
  const assignments = document.querySelector("#player-assignments");
  if (assignments) assignments.hidden = true;
  updateQuizButtonLabels();
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server returned an unexpected response.");
  }
  if (!response.ok) {
    throw new Error(body.error || "The request could not be completed.");
  }
  return body;
}

async function submitAccountForm(form, endpoint, onSuccess) {
  const formData = new FormData(form);
  const submitButton = form.querySelector("button[type=submit]");
  submitButton.disabled = true;
  setAccountStatus("");
  try {
    const result = await requestJson(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });
    await onSuccess(result);
  } catch (error) {
    setAccountStatus(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
}

const loginForm = document.querySelector("#login-form");
if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitAccountForm(loginForm, "/api/auth/login", async (result) => {
      const user = await requestJson("/api/me");
      showAccount(user.username, user.role);
      setAccountStatus("You’re logged in.");
      loginForm.reset();
    });
  });
}

const registerForm = document.querySelector("#register-form");
if (registerForm) {
  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitAccountForm(registerForm, "/api/auth/register", () => {
      registerForm.reset();
      setAccountStatus("Account created. Log in to continue.");
    });
  });
}

const logoutButton = document.querySelector("#logout-button");
if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    setAccountStatus("");
    try {
      await requestJson("/api/auth/logout", { method: "POST" });
      showAccountForms();
      setAccountStatus("You’re logged out.");
    } catch (error) {
      setAccountStatus(error.message, true);
    } finally {
      logoutButton.disabled = false;
    }
  });
}

function updateQuizButtonLabels() {
  document.querySelectorAll(".quiz-play-button").forEach((button) => {
    button.textContent = currentUsername ? "Start quiz" : "Log in to play";
  });
}

async function loadAttemptHistory() {
  const section = document.querySelector("#attempt-history");
  const status = document.querySelector("#attempt-history-status");
  const list = document.querySelector("#attempt-history-list");
  if (!section || !status || !list || !currentUsername) return;

  section.hidden = false;
  status.textContent = "Loading your quiz history…";
  list.replaceChildren();
  try {
    const attempts = await requestJson("/api/me/attempts");
    if (attempts.length === 0) {
      status.textContent = "Completed quizzes will appear here.";
      return;
    }
    status.textContent = "";
    attempts.forEach((attempt) => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = attempt.quiz_title;
      const detail = document.createElement("p");
      const date = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(attempt.created_at));
      detail.textContent = `${attempt.correct}/${attempt.total} correct · ${attempt.percent}% · ${attempt.points_awarded} points · ${date}`;
      item.append(title, detail);
      list.append(item);
    });
  } catch (error) {
    status.textContent = error.message;
  }
}

async function loadPlayerAssignments() {
  const section = document.querySelector("#player-assignments");
  const status = document.querySelector("#player-assignments-status");
  const list = document.querySelector("#player-assignments-list");
  if (!section || !status || !list || !currentUsername) return;
  section.hidden = false;
  status.textContent = "Loading assignments…";
  list.replaceChildren();
  try {
    const assignments = await requestJson("/api/me/assignments");
    if (!assignments.length) {
      status.textContent = "No quizzes have been assigned to you.";
      return;
    }
    status.textContent = "";
    assignments.forEach((assignment) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-secondary-button";
      button.textContent = assignment.quiz_title;
      button.addEventListener("click", () => {
        window.location.assign(`/quiz.html?id=${encodeURIComponent(assignment.quiz_id)}`);
      });
      const state = document.createElement("span");
      state.textContent = ` — ${assignment.completed_at ? "Completed" : "Not completed"}`;
      item.append(button, state);
      list.append(item);
    });
  } catch (error) {
    status.textContent = error.message;
  }
}

function appendLeaderboardRows(target, rows, formatter) {
  target.replaceChildren();
  rows.forEach((row) => {
    const item = document.createElement("li");
    item.textContent = formatter(row);
    target.append(item);
  });
}

async function loadLeaderboards() {
  const overall = document.querySelector("#overall-leaderboard");
  const overallStatus = document.querySelector("#overall-leaderboard-status");
  if (!overall || !overallStatus) return;
  try {
    const rows = await requestJson("/api/leaderboard");
    appendLeaderboardRows(overall, rows, (row) =>
      `#${row.rank} ${row.username} · ${row.completed_attempts} attempts · Level ${row.level}`,
    );
    overallStatus.textContent = rows.length ? "" : "No player results yet.";
  } catch (error) {
    overallStatus.textContent = error.message;
  }
}

async function loadQuizLeaderboard(quizId) {
  const list = document.querySelector("#quiz-leaderboard");
  const status = document.querySelector("#quiz-leaderboard-status");
  if (!list || !status) return;
  list.replaceChildren();
  if (!quizId) {
    status.textContent = "Choose a quiz to see scores.";
    return;
  }
  try {
    const rows = await requestJson(`/api/quizzes/${encodeURIComponent(quizId)}/leaderboard`);
    appendLeaderboardRows(list, rows, (row) =>
      `#${row.rank} ${row.username} · ${row.highest_score}/${row.total_questions} · ${row.completed_attempts} attempts`,
    );
    status.textContent = rows.length ? "" : "No completed attempts for this quiz yet.";
  } catch (error) {
    status.textContent = error.message;
  }
}

const leaderboardQuiz = document.querySelector("#leaderboard-quiz");
leaderboardQuiz?.addEventListener("change", () => loadQuizLeaderboard(leaderboardQuiz.value));

const quizList = document.querySelector("#quiz-list");
const quizListStatus = document.querySelector("#quiz-list-status");

function setQuizListStatus(message, isError = false) {
  if (!quizListStatus) return;
  quizListStatus.textContent = message;
  quizListStatus.dataset.error = String(isError);
}

function createQuizCard(quiz) {
  const card = document.createElement("article");
  card.className = "quiz-card";

  const difficulty = document.createElement("p");
  difficulty.className = "quiz-card-difficulty";
  difficulty.textContent = String(quiz.difficulty || "").replaceAll("_", " ");

  const title = document.createElement("h3");
  title.textContent = quiz.title;

  const description = document.createElement("p");
  description.className = "quiz-card-description";
  description.textContent = quiz.description || "Ready for a quick challenge?";

  const button = document.createElement("button");
  button.className = "quiz-action-button quiz-play-button";
  button.type = "button";
  button.textContent = currentUsername ? "Start quiz" : "Log in to play";
  button.addEventListener("click", () => {
    if (!currentUsername) {
      setQuizListStatus("Log in or create an account before starting a quiz.");
      document.querySelector("#account")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    window.location.assign(`/quiz.html?id=${encodeURIComponent(quiz.id)}`);
  });

  card.append(difficulty, title, description, button);
  return card;
}

async function loadQuizList() {
  try {
    const quizzes = await requestJson("/api/quizzes");
    if (!Array.isArray(quizzes)) throw new Error("The quiz list response was invalid.");
    quizList.replaceChildren();
    if (quizzes.length === 0) {
      setQuizListStatus("No quizzes are available yet.");
      return;
    }
    quizzes.forEach((quiz) => quizList.append(createQuizCard(quiz)));
    if (leaderboardQuiz) {
      leaderboardQuiz.replaceChildren(new Option("Choose a quiz", ""));
      quizzes.forEach((quiz) => leaderboardQuiz.add(new Option(quiz.title, quiz.id)));
    }
    setQuizListStatus("Choose a quiz to get started.");
  } catch (error) {
    setQuizListStatus(error.message, true);
  }
}

if (accountForms && signedInPanel) {
  requestJson("/api/me")
    .then((user) => showAccount(user.username, user.role))
    .catch((error) => {
      showAccountForms();
      if (error.message !== "Authentication required") {
        setAccountStatus(error.message, true);
      }
    });
}

loadQuizList();
loadLeaderboards();
