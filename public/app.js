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
const createQuizLink = document.querySelector("#create-quiz-link");
const quizList = document.querySelector("#quiz-list");
const quizListStatus = document.querySelector("#quiz-list-status");
let currentUsername = null;

function setAccountStatus(message, isError = false) {
  if (!accountStatus) return;
  accountStatus.textContent = message;
  accountStatus.dataset.error = String(isError);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The request could not be completed.");
  return body;
}

function showAccount(user) {
  if (!accountForms || !signedInPanel || !signedInUsername) return;
  currentUsername = user.username;
  accountForms.hidden = true;
  signedInPanel.hidden = false;
  signedInUsername.textContent = user.username;
  if (createQuizLink) createQuizLink.hidden = !["teacher", "admin"].includes(user.role);
  document.querySelectorAll(".quiz-play-link").forEach((link) => {
    link.textContent = "View quiz";
  });
}

function showAccountForms() {
  if (!accountForms || !signedInPanel) return;
  currentUsername = null;
  accountForms.hidden = false;
  signedInPanel.hidden = true;
  if (createQuizLink) createQuizLink.hidden = true;
}

async function submitAccountForm(form, endpoint, onSuccess) {
  const submitButton = form.querySelector("button[type=submit]");
  submitButton.disabled = true;
  setAccountStatus("");
  try {
    const data = new FormData(form);
    const result = await requestJson(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: data.get("username"), password: data.get("password") }),
    });
    await onSuccess(result);
  } catch (error) {
    setAccountStatus(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
}

document.querySelector("#login-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  submitAccountForm(form, "/api/auth/login", async () => {
    const user = await requestJson("/api/me");
    showAccount(user);
    setAccountStatus("You’re logged in.");
    form.reset();
  });
});

document.querySelector("#register-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  submitAccountForm(form, "/api/auth/register", () => {
    form.reset();
    setAccountStatus("Account created. Log in to continue.");
  });
});

document.querySelector("#logout-button")?.addEventListener("click", async () => {
  try {
    await requestJson("/api/auth/logout", { method: "POST" });
    showAccountForms();
    setAccountStatus("You’re logged out.");
  } catch (error) {
    setAccountStatus(error.message, true);
  }
});

function renderQuizCard(quiz) {
  const card = document.createElement("article");
  card.className = "quiz-card";
  const difficulty = document.createElement("p");
  difficulty.className = "quiz-card-difficulty";
  difficulty.textContent = quiz.difficulty.replaceAll("_", " ");
  const title = document.createElement("h3");
  title.textContent = quiz.title;
  const description = document.createElement("p");
  description.className = "quiz-card-description";
  description.textContent = quiz.description || "Ready for a quick challenge?";
  const link = document.createElement("a");
  link.className = "quiz-action-button quiz-play-link";
  link.href = `/quizzes/${encodeURIComponent(quiz.id)}`;
  link.textContent = "View quiz";
  card.append(difficulty, title, description, link);
  return card;
}

async function loadQuizList() {
  if (!quizList || !quizListStatus) return;
  try {
    const quizzes = await requestJson("/api/quizzes");
    quizList.replaceChildren(...quizzes.map(renderQuizCard));
    quizListStatus.textContent = quizzes.length ? "Choose a quiz to get started." : "No quizzes are available yet.";
  } catch (error) {
    quizListStatus.textContent = error.message;
    quizListStatus.dataset.error = "true";
  }
}

if (accountForms && signedInPanel) {
  requestJson("/api/me").then(showAccount).catch((error) => {
    showAccountForms();
    if (error.message !== "Authentication required") setAccountStatus(error.message, true);
  });
}
loadQuizList();
