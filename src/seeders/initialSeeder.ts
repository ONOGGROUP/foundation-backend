import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { env, requireEnv } from "../config/env";

type RoleSeed = readonly [roleName: string, description: string];
type PermissionSeed = readonly [
  permissionName: string,
  permissionKey: string,
  moduleName: string,
];

const ROLES: readonly RoleSeed[] = [
  ["superadmin", "Complete system access"],
  ["admin", "Permission based access"],
  ["user", "Normal registered user"],
];

const PERMISSIONS: readonly PermissionSeed[] = [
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

const MIN_PASSWORD_LENGTH = 12;

export const seedInitialPostgresDatabase = async (): Promise<void> => {
  const pool = new Pool({
    connectionString: requireEnv("DATABASE_URL"),
  });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const [roleName, description] of ROLES) {
      await client.query(
        `INSERT INTO roles (role_name, description)
         VALUES ($1, $2)
         ON CONFLICT (role_name) DO NOTHING`,
        [roleName, description]
      );
    }

    for (const [permissionName, permissionKey, moduleName] of PERMISSIONS) {
      await client.query(
        `INSERT INTO permissions (permission_name, permission_key, module_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (permission_key) DO NOTHING`,
        [permissionName, permissionKey, moduleName]
      );
    }

    const roleResult = await client.query<{ id: number }>(
      "SELECT id FROM roles WHERE role_name = $1",
      ["superadmin"]
    );

    const superAdminRole = roleResult.rows[0];
    if (!superAdminRole) {
      throw new Error("SuperAdmin role not found after seeding roles");
    }

    const {
      SUPERADMIN_NAME: name,
      SUPERADMIN_EMAIL: email,
      SUPERADMIN_PASSWORD: password,
    } = env;

    if (!name || !email || !password || password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(
        `Provide Super Admin details and a password of at least ${MIN_PASSWORD_LENGTH} characters.`
      );
    }

    const existingAdmin = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingAdmin.rowCount === 0) {
      const hashedPassword = await bcrypt.hash(password, 12);

      await client.query(
        `INSERT INTO users (name, email, password_hash, role_id)
         VALUES ($1, $2, $3, $4)`,
        [name, email, hashedPassword, superAdminRole.id]
      );

      console.log("Super Admin created successfully.");
    } else {
      console.log("Super Admin already exists. Skipping.");
    }

    await client.query("COMMIT");
    console.log("Seeder completed successfully!");
  } catch (error) {
    await client.query("ROLLBACK");
    const message = error instanceof Error ? error.message : String(error);
    console.error("Seeder failed:", message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

if (require.main === module) {
  void seedInitialPostgresDatabase();
}
