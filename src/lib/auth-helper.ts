import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function getAuthUser() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session?.user || null;
  } catch (error) {
    console.error("Error getting authenticated user:", error);
    return null;
  }
}
