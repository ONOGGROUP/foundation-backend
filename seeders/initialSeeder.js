const pool = require("../config/db");
const bcrypt = require("bcrypt");
async function seedDatabase() {
    const client = await pool.connect();


    
    try {
        await client.query("BEGIN");

        // 1. Insert Roles
        const roles = [
            ["superadmin", "Complete system access"],
            ["admin", "Permission based access"],
            ["user", "Normal registered user"],
        ];

        for (const role of roles) {
            await client.query(
                `INSERT INTO roles (role_name, description)
                 VALUES ($1, $2)
                 ON CONFLICT (role_name) DO NOTHING`,
                role
            );
        }

        // 2. Insert Permissions
        const permissions = [
            ["View Dashboard", "dashboard.view", "Dashboard"],
            ["View Admins", "admins.view", "Admin Management"],
            ["Create Admin", "admins.create", "Admin Management"],
            ["Edit Admin", "admins.edit", "Admin Management"],
            ["Delete Admin", "admins.delete", "Admin Management"],
            ["View Users", "users.view", "Users"],
            ["Create Users", "users.create", "Users"],
            ["Edit Users", "users.edit", "Users"],
            ["Delete Users", "users.delete", "Users"],
            ["View Donations", "donations.view", "Donations"],
            ["Create Donations", "donations.create", "Donations"],
            ["Edit Donations", "donations.edit", "Donations"],
            ["View Expenses", "expenses.view", "Expenses"],
            ["Create Expenses", "expenses.create", "Expenses"],
            ["View Reports", "reports.view", "Reports"],
            ["Manage Settings", "settings.manage", "Settings"],
        ];

        for (const permission of permissions) {
            await client.query(
                `INSERT INTO permissions
                (permission_name, permission_key, module_name)
                VALUES ($1, $2, $3)
                ON CONFLICT (permission_key) DO NOTHING`,
                permission
            );
        }

        // 3. Get Super Admin Role
        const roleResult = await client.query(
            "SELECT id FROM roles WHERE role_name = $1",
            ["superadmin"]
        );

        const superAdminRoleId = roleResult.rows[0].id;

        // 4. Create Super Admin
        const name = process.env.SUPERADMIN_NAME;
        const email = process.env.SUPERADMIN_EMAIL?.toLowerCase();
        const password = process.env.SUPERADMIN_PASSWORD;

        if (!name || !email || !password || password.length < 12) {
            throw new Error(
                "Provide Super Admin details and a password of at least 12 characters."
            );
        }

        const existingAdmin = await client.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
        );

        if (existingAdmin.rowCount === 0) {
            const hashedPassword = await bcrypt.hash(password, 12);

            await client.query(
                `INSERT INTO users
                (name, email, password_hash, role_id)
                VALUES ($1, $2, $3, $4)`,
                [name, email, hashedPassword, superAdminRoleId]
            );

            console.log("Super Admin created successfully.");
        } else {
            console.log("Super Admin already exists. Skipping.");
        }

        await client.query("COMMIT");

        console.log("Seeder completed successfully!");

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Seeder failed:", error.message);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

seedDatabase();