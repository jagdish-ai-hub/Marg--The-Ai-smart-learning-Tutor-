/**
 * @file Deleting a student's data — Play Store requires this to be possible
 * from inside the app.
 */

import { neon } from '@neondatabase/serverless';
import { env } from '../config/env.js';
import { store } from '../store/index.js';
import { logger } from '../utils/logger.js';

/**
 * @param {{id: string, isGuest: boolean}} user
 * @returns {Promise<void>}
 */
export async function deleteAccount(user) {
  if (user.isGuest) return store.deleteGuest(user.id);

  const sql = neon(env.DATABASE_URL);
  // Steps and messages go with their session (ON DELETE CASCADE).
  await sql.query('DELETE FROM practice_sets WHERE user_id = $1', [user.id]);
  await sql.query('DELETE FROM mistakes WHERE user_id = $1', [user.id]);
  await sql.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
  await sql.query('DELETE FROM app_users WHERE id = $1', [user.id]);
  try {
    await sql.query('DELETE FROM neon_auth."user" WHERE id::text = $1', [user.id]);
  } catch (error) {
    logger.error('Sign-in record needs deleting by hand', { userId: user.id, reason: error.message });
  }
}
