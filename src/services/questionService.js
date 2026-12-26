/**
 * @file Writes one exam-style question for a chapter.
 *
 * These are new questions written by the AI. They are not previous-year papers
 * and the app must never label them as such.
 */

import { generateStructured } from '../ai/registry.js';
import { QuestionSchema, questionJsonSchema } from '../ai/schemas.js';

const EXAMS = { jee: 'JEE Main', neet: 'NEET UG' };

const MCQ = 'Single correct option, four options labelled (A) to (D), each on its own line.';

/** The formats each exam uses. One is picked at random for variety. */
const STYLES = {
  jee: [MCQ, 'Numerical value type: no options, the answer is a number. Say how to round it.'],
  neet: [
    MCQ,
    'Assertion-Reason type: give "Assertion (A):" and "Reason (R):" lines, then four options labelled (A) to (D) about whether each is true and whether R explains A.',
    'Two-statement type: give "Statement I:" and "Statement II:", then four options labelled (A) to (D) about which are correct.',
    'Match the column type: List I with four items, List II with four items, then four options labelled (A) to (D).',
  ],
};

/**
 * @param {object} options
 * @param {'jee'|'neet'} options.exam
 * @param {string} options.subjectId
 * @param {string} options.chapter
 * @param {'easy'|'medium'|'hard'} options.difficulty
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<string>} The question text. The answer is not included.
 */
export async function generateQuestion({ exam, subjectId, chapter, difficulty, signal }) {
  const style = STYLES[exam][Math.floor(Math.random() * STYLES[exam].length)];
  const { question } = await generateStructured({
    schemaName: 'question',
    jsonSchema: questionJsonSchema,
    zodSchema: QuestionSchema,
    system: `You write one original ${EXAMS[exam]} style practice question.
${style}
It must be solvable without a figure.
Do not copy a real past paper question. Do not give the answer or any hint.
Work it out first and check that there is exactly one correct answer.
Put a real line break before every option, statement and list item.
Plain text only: no Markdown and no LaTeX. Write maths like x^2, sqrt(9), 1/2.`,
    messages: [{ role: 'user', content: `Subject: ${subjectId}. Chapter: ${chapter}. Difficulty: ${difficulty}.` }],
    temperature: 0.9,
    maxTokens: 1500,
    signal,
  });
  return question;
}
