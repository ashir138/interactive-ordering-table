// Edge-compatible JWT verification using the Web Crypto API (crypto.subtle).
// Used in src/middleware.ts which runs on the Next.js Edge runtime.
// Does NOT use jsonwebtoken or any Node.js built-ins.

import type { AuthPayload } from "@/types";

function base64urlDecode(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return arr;
}

export async function verifyJWTEdge(
  token: string,
): Promise<AuthPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;

  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const sigBytes = base64urlDecode(signature);
    const data = new TextEncoder().encode(`${header}.${payload}`);
    // Cast needed: TypeScript's Uint8Array generic is ArrayBufferLike, but Web Crypto expects ArrayBuffer
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes as unknown as ArrayBuffer, data);
    if (!valid) return null;

    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    ) as AuthPayload & { exp?: number };

    if (decoded.exp && Date.now() / 1000 > decoded.exp) return null;

    return {
      userId: decoded.userId,
      restaurantId: decoded.restaurantId,
      restaurantSlug: decoded.restaurantSlug,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}
