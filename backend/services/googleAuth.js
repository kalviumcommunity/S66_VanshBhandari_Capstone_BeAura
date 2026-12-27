const GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";

/**
 * Verifies a Google Identity Services ID token against the configured GOOGLE_CLIENT_ID.
 */
async function verifyGoogleIdToken(credential, clientId) {
  if (typeof credential !== "string" || !credential.trim() || !clientId) {
    return null;
  }

  const response = await fetch(`${GOOGLE_TOKENINFO_URL}?id_token=${encodeURIComponent(credential.trim())}`, {
    method: "GET",
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    await response.body?.cancel();
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object") return null;

  const validIssuer = data.iss === "https://accounts.google.com" || data.iss === "accounts.google.com";
  const emailVerified = data.email_verified === true || data.email_verified === "true";
  const expMs = Number(data.exp) * 1000;

  if (!validIssuer || data.aud !== clientId || !emailVerified ||
      typeof data.sub !== "string" || !data.sub ||
      typeof data.email !== "string" || !data.email ||
      !Number.isFinite(expMs) || expMs <= Date.now()) {
    return null;
  }

  return {
    sub: data.sub,
    email: data.email.trim(),
    name: typeof data.name === "string" && data.name.trim()
      ? data.name.trim().slice(0, 100)
      : data.email.split("@")[0].slice(0, 100)
  };
}

module.exports = { verifyGoogleIdToken };
