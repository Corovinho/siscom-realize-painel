import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  isAuthenticated,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function GET() {
  const authenticated = await isAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const password = typeof body?.password === "string" ? body.password : "";
    if (!verifyPassword(password)) {
      return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
    }
    await setSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
