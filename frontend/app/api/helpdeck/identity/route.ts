import crypto from "crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limiter";
import { validateOrigin } from "@/lib/security";

interface FirebaseLookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
  }>;
}

/**
 * Generates an HMAC-SHA256 userHash for HelpDeck Identity Verification.
 * Verifies the caller's Firebase ID token server-side before signing.
 */
export async function POST(request: Request) {
  try {
    if (!validateOrigin(request)) {
      return NextResponse.json(
        { error: "Forbidden: Invalid request origin" },
        { status: 403 },
      );
    }

    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`helpdeck_identity_${clientIp}`, 30, 60 * 1000);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.reset - Math.floor(Date.now() / 1000)),
          },
        },
      );
    }

    const secret = process.env.HELPDECK_IDENTITY_SECRET;
    if (!secret) {
      return NextResponse.json({ userHash: null, configured: false });
    }

    const authHeader = request.headers.get("authorization");
    const idToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!idToken) {
      return NextResponse.json(
        { error: "Missing authorization token" },
        { status: 401 },
      );
    }

    const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!firebaseApiKey) {
      return NextResponse.json(
        { error: "Firebase API key is not configured" },
        { status: 500 },
      );
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: "Invalid or expired authentication token" },
        { status: 401 },
      );
    }

    const verifyData = (await verifyRes.json()) as FirebaseLookupResponse;
    const verifiedUser = verifyData.users?.[0];
    const identifier = verifiedUser?.localId || verifiedUser?.email;

    if (!identifier) {
      return NextResponse.json(
        { error: "Unable to resolve user identity" },
        { status: 401 },
      );
    }

    const userHash = crypto
      .createHmac("sha256", secret)
      .update(identifier)
      .digest("hex");

    return NextResponse.json({ userHash, configured: true });
  } catch (error) {
    console.error("HelpDeck identity verification error:", error);
    return NextResponse.json(
      { error: "Failed to generate identity hash" },
      { status: 500 },
    );
  }
}
