/**
 * @file Writes one exam-style question for a chapter.
 *
 * These are new questions written by the AI. They are not previous-year papers
 * and the app must never label them as such.
 */

import { generateStructured } from '../ai/registry.js';
import { QuestionSchema, questionJsonSchema } from '../ai/schemas.js';

const EXAMS = { jee: 'JEE Main', neet: 'NEET UG' };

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
  const { question } = await generateStructured({
    schemaName: 'question',
    jsonSchema: questionJsonSchema,
    zodSchema: QuestionSchema,
    system: `You write one original ${EXAMS[exam]} style practice question.
Single correct option, four options labelled (A) to (D), solvable without a figure.
Do not copy a real past paper question. Do not give the answer or any hint.
Check that exactly one option is correct.
Plain text only: no Markdown and no LaTeX. Write maths like x^2, sqrt(9), 1/2.`,
    messages: [{ role: 'user', content: `Subject: ${subjectId}. Chapter: ${chapter}. Difficulty: ${difficulty}.` }],
    temperature: 0.9,
    maxTokens: 1500,
    signal,
  });
  return question;
}
