import cors from "cors";
import express, { type Application } from "express";
import { env } from "./config/env";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/errorMiddleware";
import routes from "./routes";

export const createApp = (): Application => {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    })
  );

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  app.use("/", routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
