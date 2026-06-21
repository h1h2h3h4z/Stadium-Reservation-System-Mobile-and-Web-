require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DBUSER,
  host: process.env.DBHOST,
  database: process.env.DBNAME,
  password: process.env.DBPASS,
  port: parseInt(process.env.DBPORT, 10) || 5432,
});
pool.connect()
  .then(client => {
    console.log('✅ PostgreSQL connected');
    client.release();
    
    
  })
  .catch(err => {
    console.error('❌ PostgreSQL connection error', err.stack);
  });
module.exports = pool;