const quizId = location.pathname.split("/").filter(Boolean).at(-1);
const status = document.querySelector("#quiz-status");
const content = document.querySelector("#quiz-content");
const results = document.querySelector("#quiz-results");
let quiz;

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}

function renderQuestions() {
  const root = document.querySelector("#quiz-questions");
  root.replaceChildren();
  quiz.questions.forEach((question, index) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "quiz-question";
    const legend = document.createElement("legend");
    legend.textContent = `${index + 1}. ${question.text}`;
    fieldset.append(legend);
    question.options.forEach((option, choice) => {
      const label = document.createElement("label");
      label.className = "quiz-answer";
      const input = document.createElement("input");
      input.type = "radio"; input.name = `question-${index}`; input.value = String(choice); input.required = true;
      const text = document.createElement("span"); text.textContent = option;
      label.append(input, text); fieldset.append(label);
    });
    root.append(fieldset);
  });
}

async function loadQuiz() {
  try {
    quiz = await requestJson(`/api/quizzes/${encodeURIComponent(quizId)}`);
    document.title = `${quiz.title} — zachs-quiz`;
    document.querySelector("#quiz-title").textContent = quiz.title;
    document.querySelector("#quiz-description").textContent = quiz.description || "";
    document.querySelector("#quiz-meta").textContent = `${quiz.difficulty.replaceAll("_", " ")} · ${quiz.questions.length} questions`;
    renderQuestions(); status.textContent = ""; content.hidden = false;
  } catch (error) {
    status.textContent = error.message === "Authentication required"
      ? "Log in to play this quiz. Go to the home page to sign in."
      : error.message;
    if (error.message === "Authentication required") {
      const link = document.createElement("a"); link.href = "/#account"; link.textContent = "Log in"; status.append(" ", link);
    }
  }
}

document.querySelector("#quiz-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const answers = quiz.questions.map((_, index) => Number(new FormData(event.currentTarget).get(`question-${index}`)));
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const result = await requestJson(`/api/quizzes/${encodeURIComponent(quizId)}/submit`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }),
    });
    document.querySelector("#quiz-score").textContent = `${result.correct} of ${result.total} correct`;
    document.querySelector("#quiz-percent").textContent = `${result.percent}%`;
    const list = document.querySelector("#quiz-review"); list.replaceChildren();
    result.review.forEach((item, index) => {
      const li = document.createElement("li"); li.className = "quiz-review-item";
      const q = document.createElement("h4"); q.textContent = item.question;
      const a = document.createElement("p"); a.textContent = `Your answer: ${quiz.questions[index].options[item.your_answer]}`;
      const correct = document.createElement("p"); correct.textContent = `Correct answer: ${quiz.questions[index].options[item.correct_index]}`;
      li.append(q, a, correct); list.append(li);
    });
    content.hidden = true; results.hidden = false; results.scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    document.querySelector("#play-status").textContent = error.message;
  } finally { button.disabled = false; }
});

document.querySelector("#quiz-retry").addEventListener("click", () => {
  document.querySelector("#quiz-form").reset(); results.hidden = true; content.hidden = false;
});
loadQuiz();
