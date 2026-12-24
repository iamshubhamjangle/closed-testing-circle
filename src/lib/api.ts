import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "./auth";
import { fieldErrors } from "./validators";

export async function getApiSession(req: Request) {
  return auth.api.getSession({ headers: req.headers });
}

export function unauthorized() {
  return NextResponse.json({ error: "Not signed in" }, { status: 401 });
}

export function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** One Play package is one listing here, whoever adds it first. */
export function packageTaken() {
  return NextResponse.json(
    { error: "Invalid input", fields: { packageName: "This package is already registered" } },
    { status: 409 },
  );
}

export function invalid(error: z.ZodError) {
  return NextResponse.json({ error: "Invalid input", fields: fieldErrors(error) }, { status: 400 });
}

/** True when a pg unique-constraint violation (23505) hit the named constraint. */
export function isUniqueViolation(err: unknown, constraintHint: string) {
  const e = err as { code?: string; constraint?: string; cause?: unknown };
  const pg = e?.code === "23505" ? e : (e?.cause as typeof e | undefined);
  return pg?.code === "23505" && (pg.constraint ?? "").includes(constraintHint);
}
