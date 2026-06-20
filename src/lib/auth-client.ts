import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Fallback to empty baseURL or window.location.origin
  baseURL: typeof window !== "undefined" ? window.location.origin : undefined,
});
