import type { GeneratedPaper } from "@/types/papers";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function optionLetter(index: number): string {
  return String.fromCharCode(97 + index);
}

function buildQuestions(paper: GeneratedPaper): string {
  return paper.questions
    .map((q, i) => {
      const options = q.options?.length
        ? `<ol class="options">${q.options
            .map((o, j) => `<li><span class="opt-letter">${optionLetter(j)})</span> ${escapeHtml(o)}</li>`)
            .join("")}</ol>`
        : "";
      return `
        <div class="q">
          <div class="q-head">
            <span class="q-num">${i + 1}.</span>
            <span class="q-text">${escapeHtml(q.question)}</span>
            <span class="q-marks">[${q.marks}]</span>
          </div>
          ${options}
        </div>`;
    })
    .join("");
}

function buildAnswerKey(paper: GeneratedPaper): string {
  const rows = paper.questions
    .map((q, i) => {
      let correct = "";
      if (q.options?.length) {
        const idx = q.options.findIndex((o) => o === q.answer);
        if (idx !== -1) correct = `<span class="opt-correct">(${optionLetter(idx)})</span>`;
      }
      const explanation = q.explanation
        ? `<div class="a-exp"><span class="a-exp-label">Why:</span> ${escapeHtml(q.explanation)}</div>`
        : "";
      return `
        <div class="a">
          <span class="q-num">${i + 1}.</span>
          <span class="a-ans">${escapeHtml(q.answer)}</span>
          ${correct}
          ${explanation}
        </div>`;
    })
    .join("");
  return `<h2 class="section-title">Answer Key</h2>${rows}`;
}

function buildPrintHtml(paper: GeneratedPaper, includeAnswers: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(paper.title)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: Georgia, "Times New Roman", serif;
    color: #111;
    line-height: 1.55;
    margin: 0;
    font-size: 12.5pt;
  }
  .paper-head { text-align: center; border-bottom: 2px solid #111; padding-bottom: 14px; margin-bottom: 18px; }
  h1 { font-size: 17pt; margin: 0 0 6px; }
  .meta { font-size: 10.5pt; color: #333; }
  .instructions { margin: 0 0 16px; font-style: italic; color: #222; }
  .q { margin-bottom: 16px; break-inside: avoid; }
  .q-head { display: flex; gap: 6px; }
  .q-num { font-weight: bold; }
  .q-text { flex: 1; overflow-wrap: anywhere; }
  .q-marks { font-size: 10pt; color: #333; white-space: nowrap; }
  .options { list-style: none; margin: 6px 0 0 22px; padding: 0; }
  .options li { margin-bottom: 2px; }
  .opt-letter { font-weight: bold; }
  .section-title { margin: 24px 0 12px; font-size: 14pt; border-top: 1px solid #999; padding-top: 14px; }
  .a { margin-bottom: 14px; break-inside: avoid; overflow-wrap: anywhere; }
  .a-exp { margin: 4px 0 0 18px; font-size: 10.5pt; font-style: italic; color: #444; }
  .a-exp-label { font-style: normal; font-weight: bold; }
  .opt-correct { font-weight: bold; }
  .footer { margin-top: 28px; font-size: 9pt; color: #666; text-align: center; border-top: 1px solid #ccc; padding-top: 8px; }
</style>
</head>
<body>
  <div class="paper-head">
    <h1>${escapeHtml(paper.title)}</h1>
    <div class="meta">Duration: ${paper.durationMinutes} minutes &nbsp;·&nbsp; Total marks: ${paper.totalMarks} &nbsp;·&nbsp; Questions: ${paper.questions.length}</div>
  </div>
  <p class="instructions">${escapeHtml(paper.instructions)}</p>
  ${buildQuestions(paper)}
  ${includeAnswers ? buildAnswerKey(paper) : ""}
  <div class="footer">Generated with StudentVault AI</div>
  <script>window.onload = function () { setTimeout(function () { window.onafterprint = function () { window.close(); }; window.print(); }, 250); };</script>
</body>
</html>`;
}

/** Open a print-ready version of the paper in a new window (Print dialog → Save as PDF). */
export function printPaper(paper: GeneratedPaper, includeAnswers: boolean): void {
  const win = window.open("", "_blank", "width=900,height=720");
  if (!win) {
    // Popup blocked — the browser will surface its own notice; nothing else to do.
    return;
  }
  win.document.open();
  win.document.write(buildPrintHtml(paper, includeAnswers));
  win.document.close();
  win.focus();
}
