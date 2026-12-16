import type { UserRole } from "@haritha/shared/constants";

// Adds the logged-in user (set by the auth middleware) to Express requests.
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: UserRole };
    }
  }
}

export {};
