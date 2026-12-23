import type { PublicUser, TokenPayload } from "./auth";

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
      currentUser?: PublicUser;
    }
  }
}

export {};
