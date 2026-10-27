const status = document.querySelector("#creator-status");
const form = document.querySelector("#create-quiz-form");
const editor = document.querySelector("#question-editor");
const ranges = { noobie: [2, 3], easy: [10, 12], medium: [13, 18], hard: [19, 25], very_hard: [25, 35], impossible: [36, 50] };

function addQuestion() {
  const section = document.createElement("fieldset");
  section.className = "quiz-question";
  const legend = document.createElement("legend"); legend.textContent = `Question ${editor.children.length + 1}`;
  const question = document.createElement("label"); question.textContent = "Question"; const text = document.createElement("input"); text.required = true; question.append(text);
  section.append(legend, question);
  const choices = [];
  for (let i = 0; i < 4; i++) {
    const label = document.createElement("label"); label.textContent = `Choice ${String.fromCharCode(65 + i)}`;
    const input = document.createElement("input"); input.required = true; label.append(input); choices.push(input); section.append(label);
  }
  const correctLabel = document.createElement("label"); correctLabel.textContent = "Correct choice";
  const correct = document.createElement("select");
  ["A", "B", "C", "D"].forEach((letter, index) => { const option = document.createElement("option"); option.value = String(index); option.textContent = letter; correct.append(option); });
  correctLabel.append(correct); section.append(correctLabel);
  section.dataset.question = "true"; section._fields = { text, choices, correct }; editor.append(section);
}

async function json(url, options) {
  const response = await fetch(url, options); const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed."); return data;
}

document.querySelector('[name="difficulty"]').addEventListener("change", (event) => {
  const [min, max] = ranges[event.target.value]; const points = form.elements.base_points;
  points.min = min; points.max = max; points.value = min;
});
document.querySelector("#add-question").addEventListener("click", addQuestion);

json("/api/me").then((user) => {
  if (!["teacher", "admin"].includes(user.role)) throw new Error("Only teachers and admins can create quizzes.");
  status.textContent = `Creating as ${user.role}.`; form.hidden = false; addQuestion();
}).catch((error) => {
  status.textContent = error.message;
  if (error.message === "Authentication required") {
    const link = document.createElement("a"); link.href = "/#account"; link.textContent = "Log in first."; status.append(" ", link);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const questions = [...editor.children].map((section) => ({
    text: section._fields.text.value,
    options: section._fields.choices.map((choice) => choice.value),
    correct_index: Number(section._fields.correct.value),
  }));
  const button = form.querySelector('button[type="submit"]'); button.disabled = true; status.textContent = "Creating quiz…";
  try {
    const data = new FormData(form);
    const quiz = await json("/api/admin/quizzes", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: data.get("title"), description: data.get("description"),
        difficulty: data.get("difficulty"), base_points: Number(data.get("base_points")), questions,
      }),
    });
    location.assign(`/quizzes/${encodeURIComponent(quiz.id)}`);
  } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
});
