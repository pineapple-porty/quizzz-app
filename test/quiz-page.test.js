const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const publicDir = path.join(__dirname, "../public");
const homeHtml = fs.readFileSync(path.join(publicDir, "index.html"), "utf8");
const homeScript = fs.readFileSync(path.join(publicDir, "app.js"), "utf8");
const quizHtml = fs.readFileSync(path.join(publicDir, "quiz.html"), "utf8");
const quizScript = fs.readFileSync(path.join(publicDir, "quiz.js"), "utf8");

test("quiz list appears at the bottom of home and links to dedicated quiz pages", () => {
  const accountSection = homeHtml.indexOf('class="account-section"');
  const quizSection = homeHtml.indexOf('class="topic-section"');
  const pageEnd = homeHtml.indexOf("</main>");
  assert.ok(accountSection >= 0 && quizSection > accountSection && quizSection < pageEnd);
  assert.match(homeScript, /window\.location\.assign\(`\/quiz\.html\?id=\$\{encodeURIComponent\(quiz\.id\)\}`\)/);
  assert.doesNotMatch(homeScript, /openQuiz\(/);
});

test("dedicated quiz page supports sign-in, answer submission, results, and retry", () => {
  assert.match(quizHtml, /id="quiz-form"/);
  assert.match(quizHtml, /id="quiz-results"/);
  assert.match(quizHtml, /id="quiz-auth-prompt"/);
  assert.match(quizHtml, /\/quiz\.js/);
  assert.match(quizScript, /requestJson\("\/api\/me"\)/);
  assert.match(quizScript, /\/api\/quizzes\/\$\{encodeURIComponent\(activeQuiz\.id\)\}\/submit/);
  assert.match(quizScript, /quiz-retry"\)\.addEventListener\("click", loadQuiz/);
  assert.match(quizScript, /Sign in is required before you can play/);
});
