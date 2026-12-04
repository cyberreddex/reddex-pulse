import { getCurrentAuth } from "@/lib/auth/session";
import { jsonOk } from "@/lib/http/responses";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonOk({ authenticated: false, user: null });
  }
  return jsonOk({
    authenticated: true,
    user: {
      id: auth.userId,
      email: auth.email,
      displayName: auth.displayName,
      role: auth.role,
      mfaEnabled: auth.mfaEnabled,
      mfaVerified: auth.mfaVerified,
    },
  });
}
