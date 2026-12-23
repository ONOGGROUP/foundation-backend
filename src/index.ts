import type { Server } from "node:http";
import { createApp } from "./app";
import { connectDB, disconnectDB } from "./config/db";
import { env } from "./config/env";
import routes from "./routes";
import { ensureDefaultRbacData } from "./services/rbacService";

const app = createApp(routes);
let server: Server | undefined;
let isShuttingDown = false;

const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error("Graceful shutdown failed:", error);
    process.exit(1);
  }
};

const bootstrap = async (): Promise<void> => {
  try {
    await connectDB();
    await ensureDefaultRbacData();

    server = app.listen(env.PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Server startup error:", message);
    process.exit(1);
  }
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  void shutdown("uncaughtException");
});

void bootstrap();
