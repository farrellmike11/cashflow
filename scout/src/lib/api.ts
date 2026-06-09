import { NextResponse } from "next/server";
import { z } from "zod";
import { logger } from "./logger";
import { rateLimit, type RateLimitOptions } from "./ratelimit";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, data }, { status });
}

export function err(
  status: number,
  message: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { message, details } },
    { status }
  );
}

type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S
): Promise<ParseResult<z.infer<S>>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return { ok: false, response: err(400, "Request body must be valid JSON") };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      response: err(
        422,
        "Validation failed",
        parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        }))
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

function clientKey(req: Request): string {
  // Local-first single-user app; forwarded-for matters only if hosted later.
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/** Returns a 429 response if over limit, else null. */
export function limited(
  req: Request,
  route: string,
  opts?: RateLimitOptions
): NextResponse | null {
  const result = rateLimit(`${clientKey(req)}:${route}`, opts);
  if (result.ok) return null;
  logger.warn({ route }, "rate limited");
  return NextResponse.json(
    { ok: false, error: { message: "Too many requests" } },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSec) },
    }
  );
}

export function handleRouteError(route: string, e: unknown): NextResponse {
  const message = e instanceof Error ? e.message : String(e);
  logger.error({ route, err: message }, "route error");
  return err(500, "Internal error");
}
