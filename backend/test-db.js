require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
    try {
        const conn = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });
        const [rows] = await conn.query('SELECT COUNT(*) AS total FROM users');
        console.log('MySQL connected. Users in database:', rows[0].total);
        await conn.end();
    } catch (err) {
        console.error('Connection failed:', err.message);
    }
})();