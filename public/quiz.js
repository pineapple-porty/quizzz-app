const quizId = new URLSearchParams(window.location.search).get("id");
const quizStatus = document.querySelector("#quiz-status");
const authPrompt = document.querySelector("#quiz-auth-prompt");
const playPanel = document.querySelector("#quiz-play");
const resultPanel = document.querySelector("#quiz-results");
const quizForm = document.querySelector("#quiz-form");
const questionsContainer = document.querySelector("#quiz-questions");
const formStatus = document.querySelector("#quiz-form-status");
let activeQuiz = null;

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server returned an unexpected response.");
  }
  if (!response.ok) throw new Error(body.error || "The request could not be completed.");
  return body;
}

function setStatus(message, isError = false) {
  quizStatus.textContent = message;
  quizStatus.dataset.error = String(isError);
}

function renderQuestions(quiz) {
  questionsContainer.replaceChildren();
  quiz.questions.forEach((question, questionIndex) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "quiz-question";

    const legend = document.createElement("legend");
    legend.textContent = `${questionIndex + 1}. ${question.text}`;
    fieldset.append(legend);

    question.options.forEach((text, optionIndex) => {
      const label = document.createElement("label");
      label.className = "quiz-answer";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = `question-${questionIndex}`;
      input.value = String(optionIndex);
      input.required = true;

      const letter = document.createElement("span");
      letter.className = "quiz-answer-letter";
      letter.textContent = String.fromCharCode(65 + optionIndex);

      const answerText = document.createElement("span");
      answerText.textContent = text;
      label.append(input, letter, answerText);
      fieldset.append(label);
    });

    questionsContainer.append(fieldset);
  });
}

async function loadQuiz() {
  if (!quizId) {
    setStatus("Choose a quiz from the quiz list first.", true);
    return;
  }

  setStatus("Loading quiz…");
  authPrompt.hidden = true;
  playPanel.hidden = true;
  resultPanel.hidden = true;
  try {
    await requestJson("/api/me");
    const quiz = await requestJson(`/api/quizzes/${encodeURIComponent(quizId)}`);
    if (
      !Array.isArray(quiz.questions) ||
      quiz.questions.length === 0 ||
      quiz.questions.some((question) => !Array.isArray(question.options) || question.options.length !== 4)
    ) {
      throw new Error("This quiz is not ready to play.");
    }
    activeQuiz = quiz;
    document.querySelector("#quiz-title").textContent = quiz.title;
    document.querySelector("#quiz-description").textContent = quiz.description || "";
    document.querySelector("#quiz-meta").textContent =
      `${String(quiz.difficulty || "").replaceAll("_", " ")} · ${quiz.questions.length} questions`;
    renderQuestions(quiz);
    formStatus.textContent = "";
    playPanel.hidden = false;
    setStatus("");
  } catch (error) {
    if (error.message === "Authentication required") {
      authPrompt.hidden = false;
      setStatus("Sign in is required before you can play.");
      return;
    }
    setStatus(error.message, true);
  }
}

function renderResults(result) {
  if (!activeQuiz || !Array.isArray(result.review) || result.review.length !== activeQuiz.questions.length) {
    throw new Error("The results response was invalid.");
  }

  playPanel.hidden = true;
  document.querySelector("#quiz-score").textContent = `${result.correct} of ${result.total} correct`;
  document.querySelector("#quiz-percent").textContent = `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(result.percent)}%`;
  document.querySelector("#quiz-points").textContent = `${result.points_awarded} points earned`;
  document.querySelector("#quiz-multiplier").textContent =
    `Multiplier: ×${Number(result.multiplier_applied).toFixed(1)}`;
  document.querySelector("#quiz-streak").textContent = `Current streak: ${result.new_streak}`;
  document.querySelector("#quiz-level").textContent = `Level ${result.level}`;

  const reviewList = document.querySelector("#quiz-review");
  reviewList.replaceChildren();
  result.review.forEach((item, index) => {
    const question = activeQuiz.questions[index];
    const reviewItem = document.createElement("li");
    reviewItem.className = item.your_answer === item.correct_index
      ? "quiz-review-item is-correct"
      : "quiz-review-item is-incorrect";

    const questionText = document.createElement("h3");
    questionText.textContent = item.question;
    const yourAnswer = document.createElement("p");
    yourAnswer.textContent = `Your answer: ${question.options[item.your_answer]}`;
    const correctAnswer = document.createElement("p");
    correctAnswer.textContent = `Correct answer: ${question.options[item.correct_index]}`;
    reviewItem.append(questionText, yourAnswer, correctAnswer);
    reviewList.append(reviewItem);
  });
  quizStatus.textContent = "";
  resultPanel.hidden = false;
}

quizForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!activeQuiz) return;

  const answers = activeQuiz.questions.map((_, index) => {
    const selected = quizForm.querySelector(`input[name="question-${index}"]:checked`);
    return selected ? Number(selected.value) : null;
  });
  if (answers.some((answer) => answer === null)) {
    formStatus.textContent = "Answer every question before submitting.";
    return;
  }

  const submitButton = quizForm.querySelector("button[type=submit]");
  submitButton.disabled = true;
  formStatus.textContent = "";
  try {
    const result = await requestJson(`/api/quizzes/${encodeURIComponent(activeQuiz.id)}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    renderResults(result);
  } catch (error) {
    formStatus.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#quiz-back").addEventListener("click", () => {
  window.location.assign("/#topics");
});
document.querySelector("#quiz-results-back").addEventListener("click", () => {
  window.location.assign("/#topics");
});
document.querySelector("#quiz-retry").addEventListener("click", loadQuiz);

loadQuiz();
