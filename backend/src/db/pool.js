import pkg from 'pg';
const { Pool } = pkg;

// Use real PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

export const query = (text, params) => pool.query(text, params);
export const getClient = () => pool.connect();
export default pool;
