
const pool = require("../config/db");

const findUserByEmail = async (email) => {
    const query = `
        SELECT
            u.id,
            u.name,
            u.email,
            u.phone,
            u.password_hash,
            u.role_id,
            r.role_name,
            u.status
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE LOWER(u.email) = LOWER($1)
        LIMIT 1
    `;

    const result = await pool.query(query, [email]);

    return result.rows[0];
};

const findUserById = async (id) => {
    const result = await pool.query(
        `SELECT
            u.id,
            u.name,
            u.email,
            u.phone,
            u.role_id,
            r.role_name,
            u.status
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.id = $1`,
        [id]
    );

    return result.rows[0];
};

module.exports = {
    findUserByEmail,
    findUserById
};
