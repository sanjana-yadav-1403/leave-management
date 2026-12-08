const db = require('../config/db');

/**
 * Execute a query with parameters
 */
const executeQuery = async (query, params = []) => {
  try {
    const result = await db.query(query, params);
    return { success: true, data: result.rows };
  } catch (error) {
    console.error('Database query error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Execute a query that expects a single row
 */
const executeQuerySingle = async (query, params = []) => {
  try {
    const result = await db.query(query, params);
    return { 
      success: true, 
      data: result.rows.length > 0 ? result.rows[0] : null 
    };
  } catch (error) {
    console.error('Database query error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Begin transaction
 */
const beginTransaction = async () => {
  const client = await db.pool.connect();
  await client.query('BEGIN');
  return client;
};

/**
 * Commit transaction
 */
const commitTransaction = async (client) => {
  await client.query('COMMIT');
  client.release();
};

/**
 * Rollback transaction
 */
const rollbackTransaction = async (client) => {
  await client.query('ROLLBACK');
  client.release();
};

module.exports = {
  executeQuery,
  executeQuerySingle,
  beginTransaction,
  commitTransaction,
  rollbackTransaction
};