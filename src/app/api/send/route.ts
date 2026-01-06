import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { brokers, requests, users } from "@/db/schema";
import { buildGdprEmail } from "@/lib/email/gdprTemplate";

type SendFromMode = "own" | "disposable";

type Payload = {
  identityEmail: string;
  sendFromMode: SendFromMode;
  fromEmail: string;
  smtp: null | {
    host: string;
    port: number;
    secure: boolean;
    auth: { user: string; pass: string };
  };
  brokers: Array<{ id: string; name: string; to: string }>;
};

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof body !== "object" || !body) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const p = body as Partial<Payload>;

  if (!p.identityEmail || typeof p.identityEmail !== "string") {
    return NextResponse.json({ error: "Missing identityEmail" }, { status: 400 });
  }
  if (!p.fromEmail || typeof p.fromEmail !== "string") {
    return NextResponse.json({ error: "Missing fromEmail" }, { status: 400 });
  }
  if (!p.sendFromMode || (p.sendFromMode !== "own" && p.sendFromMode !== "disposable")) {
    return NextResponse.json({ error: "Invalid sendFromMode" }, { status: 400 });
  }
  if (!Array.isArray(p.brokers) || p.brokers.length === 0) {
    return NextResponse.json({ error: "Missing brokers" }, { status: 400 });
  }

  if (p.sendFromMode === "own") {
    if (!p.smtp || typeof p.smtp !== "object") {
      return NextResponse.json({ error: "Missing smtp" }, { status: 400 });
    }
  }

  const existingUser = await db
    .select()
    .from(users)
    .where(eq(users.email, p.identityEmail))
    .limit(1);

  const userId =
    existingUser[0]?.id ??
    (
      await db
        .insert(users)
        .values({ email: p.identityEmail })
        .returning({ id: users.id })
    )[0].id;

  for (const b of p.brokers) {
    if (!b || typeof b !== "object" || typeof b.name !== "string" || typeof b.to !== "string") continue;
    const found = await db
      .select()
      .from(brokers)
      .where(eq(brokers.email, b.to))
      .limit(1);

    if (!found[0]) {
      await db.insert(brokers).values({ name: b.name, email: b.to });
    }
  }

  if (p.sendFromMode === "disposable") {
    const apiKey = process.env.RESEND_API_KEY;
    const fromDomain = process.env.RESEND_FROM_DOMAIN;

    if (!apiKey) {
      return NextResponse.json({ error: "Missing RESEND_API_KEY" }, { status: 500 });
    }
    if (!fromDomain) {
      return NextResponse.json({ error: "Missing RESEND_FROM_DOMAIN" }, { status: 500 });
    }

    void new Resend(apiKey); // validate module + key presence; actual sending happens in worker later

    for (const broker of p.brokers) {
      if (!broker || typeof broker !== "object" || typeof broker.to !== "string" || typeof broker.name !== "string") {
        continue;
      }

      const { subject, text } = buildGdprEmail({
        companyName: broker.name,
        fromEmail: p.fromEmail,
        identityEmail: p.identityEmail,
      });

      const brokerRow = await db
        .select()
        .from(brokers)
        .where(eq(brokers.email, broker.to))
        .limit(1);

      await db.insert(requests).values({
        userId,
        brokerId: brokerRow[0]?.id,
        toEmail: broker.to,
        status: "QUEUED",
        identityEmail: p.identityEmail,
        fromEmail: p.fromEmail,
        sendFromMode: p.sendFromMode,
        subject,
        body: text,
      });
    }

    return NextResponse.json(
      {
        queuedCount: p.brokers.length,
        note: "Queued only. A worker will deliver QUEUED requests later.",
      },
      { status: 200 }
    );
  }

  const smtp = p.smtp as NonNullable<Payload["smtp"]>;
  void nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.auth.user || p.fromEmail,
      pass: smtp.auth.pass,
    },
  });

  for (const broker of p.brokers) {
    if (!broker || typeof broker !== "object" || typeof broker.to !== "string" || typeof broker.name !== "string") {
      continue;
    }

    const { subject, text } = buildGdprEmail({
      companyName: broker.name,
      fromEmail: p.fromEmail,
      identityEmail: p.identityEmail,
    });

    const brokerRow = await db
      .select()
      .from(brokers)
      .where(eq(brokers.email, broker.to))
      .limit(1);

    await db.insert(requests).values({
      userId,
      brokerId: brokerRow[0]?.id,
      toEmail: broker.to,
      status: "QUEUED",
      identityEmail: p.identityEmail,
      fromEmail: p.fromEmail,
      sendFromMode: p.sendFromMode,
      subject,
      body: text,
    });
  }

  return NextResponse.json(
    {
      queuedCount: p.brokers.length,
      note: "Queued only. A worker will deliver QUEUED requests later.",
    },
    { status: 200 }
  );
}
