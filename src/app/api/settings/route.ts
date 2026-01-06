import { NextResponse } from "next/server";
import {
  clearSenderSettingsCookie,
  getSenderSettingsFromCookies,
  setSenderSettingsCookie,
  type SenderSettings,
} from "@/lib/session/cookies";

export async function GET() {
  const settings = await getSenderSettingsFromCookies();
  return NextResponse.json({ settings }, { status: 200 });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const s = body as Partial<SenderSettings>;
  if (!s.identityEmail || typeof s.identityEmail !== "string") {
    return NextResponse.json({ error: "Missing identityEmail" }, { status: 400 });
  }
  if (!s.sendFromMode || (s.sendFromMode !== "own" && s.sendFromMode !== "disposable")) {
    return NextResponse.json({ error: "Invalid sendFromMode" }, { status: 400 });
  }
  if (!s.fromEmail || typeof s.fromEmail !== "string") {
    return NextResponse.json({ error: "Missing fromEmail" }, { status: 400 });
  }

  const normalized: SenderSettings = {
    identityEmail: s.identityEmail.trim(),
    sendFromMode: s.sendFromMode,
    fromEmail: s.fromEmail.trim(),
    smtpHost: s.smtpHost?.trim(),
    smtpPort: typeof s.smtpPort === "number" ? s.smtpPort : undefined,
    smtpSecure: typeof s.smtpSecure === "boolean" ? s.smtpSecure : undefined,
    smtpUser: s.smtpUser?.trim(),
    smtpPass: s.smtpPass,
    disposableLocalPart: s.disposableLocalPart?.trim(),
  };

  await setSenderSettingsCookie(normalized);
  return NextResponse.json({ ok: true }, { status: 200 });
}

export async function DELETE() {
  await clearSenderSettingsCookie();
  return NextResponse.json({ ok: true }, { status: 200 });
}
