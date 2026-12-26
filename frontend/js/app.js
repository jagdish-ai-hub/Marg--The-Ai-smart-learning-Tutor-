/**
 * Wires app.html — the home screen: subject picker, the composer (text, or a
 * photo that gets transcribed first), the session list, and the standalone
 * concept-explainer modal.
 */

import { MargClient, isQuotaError } from './marg-client.js';
import { API_BASE } from './config.js';
import { icons } from './icons.js';
import { escapeHtml, timeAgo, toast } from './format.js';
import { renderShell } from './shell.js';
import { accentClass } from './subjects-ui.js';
import { EXAMS } from './syllabus.js';
import { registerServiceWorker } from './pwa.js';

registerServiceWorker();

const marg = new MargClient(API_BASE);
renderShell('home', marg);

/** @type {Map<string, object>} subjectId -> subject, filled once subjects load */
const subjectsById = new Map();

/** Remembered choices are a convenience only; storage may be unavailable. */
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* ignore */ } };
const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

let exam = EXAMS[recall('marg_exam')] ? recall('marg_exam') : 'jee';
let subjectId = 'physics';

const el = Object.fromEntries(Object.entries({
  examSwitch: 'exam-switch', chips: 'subject-chips', chapter: 'chapter-select', difficulty: 'difficulty-select',
  questionBtn: 'question-btn', problemInput: 'problem-input', composerError: 'composer-error',
  startBtn: 'start-session-btn', refusalBanner: 'refusal-banner', sessionsList: 'sessions-list',
  cameraBtn: 'camera-btn', uploadBtn: 'upload-btn', cameraInput: 'camera-input', uploadInput: 'upload-input',
  photoPreview: 'photo-preview', photoStatus: 'photo-status', photoModal: 'photo-modal',
  photoProblemsList: 'photo-problems-list', conceptBtn: 'concept-btn', conceptModal: 'concept-modal',
  conceptForm: 'concept-form', conceptResult: 'concept-result', conceptSubject: 'concept-subject',
  conceptText: 'concept-text', conceptDepth: 'concept-depth', conceptSubmit: 'concept-submit',
  conceptAgain: 'concept-again', conceptAnswer: 'concept-answer',
}).map(([key, id]) => [key, document.getElementById(id)]));

document.getElementById('camera-icon').innerHTML = icons.camera({ size: 18 });
document.getElementById('close-icon-1').innerHTML = icons.close({ size: 18 });
document.getElementById('close-icon-2').innerHTML = icons.close({ size: 18 });

function setComposerError(message) {
  el.composerError.textContent = message ?? '';
  el.composerError.hidden = !message;
}

/** A message a student can act on, instead of a reference number. */
function friendly(err) {
  if (err.code === 'VALIDATION_FAILED') return err.details?.fields?.[0]?.message ?? err.message;
  if (err.code === 'RATE_LIMITED' || isQuotaError(err)) return err.message;
  if (err.code?.startsWith('PROVIDER')) return 'Marg is busy right now. Wait a minute and try again.';
  return 'Could not reach Marg. Check your internet and try again.';
}

// ---------------------------------------------------------------------------
// Exam, subject and chapter
// ---------------------------------------------------------------------------

function renderPickers() {
  const { subjects } = EXAMS[exam];
  if (!subjects[subjectId]) subjectId = Object.keys(subjects)[0];

  el.examSwitch.querySelectorAll('button').forEach((btn) => {
    const active = btn.dataset.exam === exam;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  el.chips.innerHTML = Object.entries(subjects).map(([id, [label]]) => `
    <button type="button" class="chip${id === subjectId ? ' is-active' : ''}" data-subject-id="${id}" aria-pressed="${id === subjectId}">${label}</button>
  `).join('');
  el.chapter.innerHTML = subjects[subjectId][1]
    .map((chapter) => `<option>${escapeHtml(chapter)}</option>`).join('');
}

el.examSwitch.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-exam]');
  if (!btn) return;
  exam = btn.dataset.exam;
  remember('marg_exam', exam);
  renderPickers();
});

el.chips.addEventListener('click', (e) => {
  const chip = e.target.closest('button[data-subject-id]');
  if (!chip) return;
  subjectId = chip.dataset.subjectId;
  setComposerError(null);
  renderPickers();
});

async function loadSubjects() {
  const { subjects } = await marg.getSubjects();
  subjects.forEach((subject) => subjectsById.set(subject.id, subject));
  el.conceptSubject.innerHTML = subjects
    .map((s) => `<option value="${s.id}">${escapeHtml(s.label)}</option>`)
    .join('');
}

// ---------------------------------------------------------------------------
// Start solving
// ---------------------------------------------------------------------------

async function startSession(problem, button) {
  const label = button.textContent;
  setComposerError(null);
  el.refusalBanner.hidden = true;
  button.disabled = true;
  button.textContent = 'Getting the steps ready…';

  try {
    const result = await marg.createSession(subjectId, problem);
    if (result.refused) {
      el.refusalBanner.hidden = false;
      el.refusalBanner.textContent = result.message.content;
      return;
    }
    window.location.href = `session.html#${encodeURIComponent(result.session.id)}`;
  } catch (err) {
    setComposerError(friendly(err));
    el.composerError.scrollIntoView({ block: 'center' });
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

el.startBtn.addEventListener('click', () => {
  const problem = el.problemInput.value.trim();
  if (problem.length < 3) {
    setComposerError('Take a photo or type your question first.');
    return el.problemInput.focus();
  }
  return startSession(problem, el.startBtn);
});

el.questionBtn.addEventListener('click', async () => {
  el.questionBtn.disabled = true;
  el.questionBtn.textContent = 'Writing a question…';
  try {
    const { question } = await marg.generateQuestion(exam, subjectId, el.chapter.value, el.difficulty.value);
    el.problemInput.value = question;
    el.problemInput.rows = 9;
    setComposerError(null);
    el.problemInput.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } catch (err) {
    toast(friendly(err), { variant: 'danger' });
  } finally {
    el.questionBtn.disabled = false;
    el.questionBtn.textContent = 'Give me a question';
  }
});

// ---------------------------------------------------------------------------
// Photo -> read it -> show the text for checking
// ---------------------------------------------------------------------------

/** Phone photos are huge; a smaller JPEG uploads faster and reads just as well. */
async function shrink(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'question.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

function setPhotoStatus(message) {
  el.photoStatus.textContent = message ?? '';
  el.photoStatus.hidden = !message;
}

function useProblem(problem, studentWorking) {
  el.problemInput.value = studentWorking ? `${problem.text}\n\nMy working: ${studentWorking}` : problem.text;
  el.problemInput.rows = 7;
  setPhotoStatus('Check the question below. Fix anything Marg misread, then tap "Solve it with me".');
}

async function readPhoto(input) {
  const [file] = input.files;
  input.value = '';
  if (!file) return;

  setComposerError(null);
  el.photoPreview.hidden = false;
  el.photoPreview.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Your photo" />`;
  el.cameraBtn.disabled = el.uploadBtn.disabled = true;
  setPhotoStatus('Reading your photo…');

  try {
    const { subjectId: found, problems, studentWorking } = await marg.transcribe(await shrink(file));
    if (found && EXAMS[exam].subjects[found]) {
      subjectId = found;
      renderPickers();
    }
    if (problems.length === 0) {
      setPhotoStatus('Marg could not read a question there. Try a closer, brighter photo.');
    } else if (problems.length === 1) {
      useProblem(problems[0], studentWorking);
    } else {
      setPhotoStatus(null);
      openProblemPicker(problems, studentWorking);
    }
  } catch (err) {
    setPhotoStatus(friendly(err));
  } finally {
    el.cameraBtn.disabled = el.uploadBtn.disabled = false;
  }
}

el.cameraBtn.addEventListener('click', () => el.cameraInput.click());
el.uploadBtn.addEventListener('click', () => el.uploadInput.click());
el.cameraInput.addEventListener('change', () => readPhoto(el.cameraInput));
el.uploadInput.addEventListener('change', () => readPhoto(el.uploadInput));

function openProblemPicker(problems, studentWorking) {
  el.photoProblemsList.innerHTML = problems.map((p, i) => `
    <button type="button" class="card btn-block" style="text-align:left;" data-index="${i}">
      ${p.label ? `<span class="badge badge-neutral">${escapeHtml(p.label)}</span> ` : ''}
      <span>${escapeHtml(p.text)}</span>
    </button>
  `).join('');

  el.photoProblemsList.querySelectorAll('button[data-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      useProblem(problems[Number(btn.dataset.index)], studentWorking);
      closeModal(el.photoModal);
    });
  });

  openModal(el.photoModal);
}

// ---------------------------------------------------------------------------
// Concept explainer modal
// ---------------------------------------------------------------------------

function resetConceptModal() {
  el.conceptForm.hidden = false;
  el.conceptResult.hidden = true;
  el.conceptText.value = '';
}

el.conceptBtn.addEventListener('click', () => { resetConceptModal(); openModal(el.conceptModal); });
el.conceptAgain.addEventListener('click', resetConceptModal);

el.conceptSubmit.addEventListener('click', async () => {
  const concept = el.conceptText.value.trim();
  if (!concept) return el.conceptText.focus();

  el.conceptSubmit.disabled = true;
  el.conceptSubmit.textContent = 'Thinking…';

  try {
    const { explanation } = await marg.explainConcept(el.conceptSubject.value, concept, el.conceptDepth.value);
    el.conceptAnswer.textContent = explanation;
    el.conceptForm.hidden = true;
    el.conceptResult.hidden = false;
  } catch (err) {
    toast(err.message ?? 'Could not explain that right now.', { variant: 'danger' });
  } finally {
    el.conceptSubmit.disabled = false;
    el.conceptSubmit.textContent = 'Explain it';
  }
});

// ---------------------------------------------------------------------------
// Session list
// ---------------------------------------------------------------------------

function renderSessionCard(session) {
  const subject = subjectsById.get(session.subjectId);
  const dotClass = subject ? accentClass(subject.accent) : 'dot-amber';
  const statusBadge = session.status === 'completed'
    ? `<span class="badge badge-correct">${icons.check({ size: 12 })} done</span>`
    : `<span class="badge badge-active">active</span>`;

  const card = document.createElement('div');
  card.className = 'session-card';
  card.innerHTML = `
    <span class="subject-dot ${dotClass}"></span>
    <div class="session-card__body">
      <div class="session-card__title" data-title>${escapeHtml(session.title || 'Untitled session')}</div>
      <div class="session-card__meta">
        <span>${escapeHtml(subject?.label ?? session.subjectId)}</span>
        <span>·</span>
        <span>${timeAgo(session.updatedAt)}</span>
        ${statusBadge}
      </div>
    </div>
    <div class="session-card__actions">
      <button class="btn-icon" data-action="rename" title="Rename">${icons.pencil({ size: 15 })}</button>
      <button class="btn-icon" data-action="delete" title="Delete">${icons.trash({ size: 15 })}</button>
    </div>
  `;

  card.addEventListener('click', () => {
    window.location.href = `session.html#${encodeURIComponent(session.id)}`;
  });

  const titleEl = card.querySelector('[data-title]');
  card.querySelector('[data-action="rename"]').addEventListener('click', (e) => {
    e.stopPropagation();
    const input = document.createElement('input');
    input.className = 'session-title-edit';
    input.value = session.title || '';
    titleEl.replaceWith(input);
    input.focus();
    input.select();

    const commit = async () => {
      const title = input.value.trim();
      if (title && title !== session.title) {
        try {
          await marg.renameSession(session.id, title);
          session.title = title;
        } catch {
          toast('Could not rename that session.', { variant: 'danger' });
        }
      }
      input.replaceWith(titleEl);
      titleEl.textContent = session.title || 'Untitled session';
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') input.blur();
      if (ev.key === 'Escape') { input.value = session.title || ''; input.blur(); }
    });
  });

  const deleteBtn = card.querySelector('[data-action="delete"]');
  let confirmTimer;
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!deleteBtn.classList.contains('confirming')) {
      deleteBtn.classList.add('confirming');
      deleteBtn.title = 'Click again to delete';
      confirmTimer = setTimeout(() => {
        deleteBtn.classList.remove('confirming');
        deleteBtn.title = 'Delete';
      }, 3000);
      return;
    }
    clearTimeout(confirmTimer);
    try {
      await marg.deleteSession(session.id);
      card.remove();
      toast('Session deleted.');
      if (!el.sessionsList.children.length) renderEmptySessions();
    } catch {
      toast('Could not delete that session.', { variant: 'danger' });
    }
  });

  return card;
}

function renderEmptySessions() {
  el.sessionsList.innerHTML = `
    <div class="empty-state card">
      <div class="empty-icon">${icons.circleQuestion({ size: 40 })}</div>
      <h3>Nothing yet</h3>
      <p>Your solved questions will show up here.</p>
    </div>
  `;
}

async function loadSessions() {
  try {
    const { sessions } = await marg.listSessions();
    el.sessionsList.innerHTML = '';
    if (sessions.length === 0) return renderEmptySessions();
    sessions.forEach((session) => el.sessionsList.appendChild(renderSessionCard(session)));
  } catch {
    el.sessionsList.innerHTML = '<p class="text-dim">Could not load your sessions.</p>';
  }
}

// ---------------------------------------------------------------------------
// Modal plumbing (shared by concept + photo modals)
// ---------------------------------------------------------------------------

function openModal(modal) { modal.hidden = false; }
function closeModal(modal) { modal.hidden = true; }

[el.conceptModal, el.photoModal].forEach((modal) => {
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); });
});
document.getElementById('concept-close').addEventListener('click', () => closeModal(el.conceptModal));
document.getElementById('photo-modal-close').addEventListener('click', () => closeModal(el.photoModal));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  [el.conceptModal, el.photoModal].forEach((modal) => { if (!modal.hidden) closeModal(modal); });
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

(async function init() {
  renderPickers();
  try {
    await marg.ready();
    await Promise.all([loadSubjects(), loadSessions()]);
  } catch {
    setComposerError('Could not reach Marg. Check your internet and reload.');
  }
})();
