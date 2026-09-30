import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { SESSION_COOKIE } from "@/lib/auth/cookies";
import { rateLimit } from "@/lib/ratelimit";

const PUBLIC_PATHS = new Set(["/login", "/register"]);
const AUTH_RATE_LIMITED_PATHS = new Set(["/login", "/register"]);

// Visitors (no account) can browse workout plans read-only, matching the API's existing
// optionalAuth support on listPlans/getPlan. Creating, editing, logging, cardio, food, profile,
// and progress all still require an account.
const VISITOR_PATH_PATTERNS = [/^\/workouts$/, /^\/workouts\/\d+$/];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || VISITOR_PATH_PATTERNS.some((p) => p.test(pathname));
}

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function withSecurityHeaders(res: NextResponse): NextResponse {
  // Next.js dev mode's live-reload/HMR runtime relies on eval() (see the "1 Issue" dev overlay
  // warning). Desktop Chromium tolerates its absence for everything except that diagnostic
  // feature; some mobile WebViews don't, and fail to hydrate at all — buttons render but never
  // respond to taps. 'unsafe-eval' is dev-only; production builds never need or get it.
  const scriptSrc = process.env.NODE_ENV === "development" ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";
  res.headers.set(
    "Content-Security-Policy",
    `default-src 'self'; img-src 'self' data: https:; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; connect-src 'self' https:;`
  );
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = clientIp(req);

  if (AUTH_RATE_LIMITED_PATHS.has(pathname) && req.method === "POST") {
    const { success } = await rateLimit(`auth:${ip}`, { limit: 10, windowSeconds: 60 });
    if (!success) {
      return withSecurityHeaders(new NextResponse("Too many attempts, try again shortly.", { status: 429 }));
    }
  } else {
    const { success } = await rateLimit(`general:${ip}`, { limit: 300, windowSeconds: 60 });
    if (!success) {
      return withSecurityHeaders(new NextResponse("Too many requests.", { status: 429 }));
    }
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let authenticated = false;
  if (token) {
    try {
      await verifyToken(token);
      authenticated = true;
    } catch {
      authenticated = false;
    }
  }

  if (!isPublicPath(pathname) && !authenticated) {
    const loginUrl = new URL("/login", req.url);
    return withSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  if (PUBLIC_PATHS.has(pathname) && authenticated) {
    return withSecurityHeaders(NextResponse.redirect(new URL("/", req.url)));
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  // api/integrations/apple-health authenticates via a per-user secret token in the URL, not the
  // session cookie — it's called by the Health Auto Export iOS app, which has no login session.
  // manifest.webmanifest, apple-icon.png and icons/ are fetched by the browser when adding the app
  // to the home screen, often without the session cookie, so they must never redirect to /login.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|apple-icon.png|icons/|api/uploadthing|api/integrations/apple-health).*)",
  ],
};
