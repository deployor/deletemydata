import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { asc, eq, and } from "drizzle-orm";

import { db } from "@/db";
import { requests } from "@/db/schema";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  auth: { user: string; pass: string };
};

export async function POST(req: Request) {
  let body: { smtp?: SmtpConfig; limit?: number; identityEmail?: string } = {};
  try {
    body = await req.json();
  } catch {
  }

  const url = new URL(req.url);
  const limit = Number(body.limit ?? url.searchParams.get("limit") ?? "10");
  const perEmailMs = Number(url.searchParams.get("perEmailMs") ?? "2000");

  let whereClause;
  
  if (body.smtp && body.identityEmail) {
    whereClause = and(
      eq(requests.status, "QUEUED"),
      eq(requests.sendFromMode, "own"),
      eq(requests.identityEmail, body.identityEmail)
    );
  } else {
    whereClause = and(
      eq(requests.status, "QUEUED"),
      eq(requests.sendFromMode, "disposable")
    );
  }

  const rows = await db
    .select()
    .from(requests)
    .where(whereClause)
    .orderBy(asc(requests.createdAt))
    .limit(Number.isFinite(limit) ? limit : 20);

  let sent = 0;
  let failed = 0;

  let transporter: nodemailer.Transporter | null = null;
  if (body.smtp) {
    transporter = nodemailer.createTransport({
      host: body.smtp.host,
      port: body.smtp.port,
      secure: body.smtp.secure,
      auth: body.smtp.auth,
    });
  }

  for (const r of rows) {
    if (!r.toEmail) {
      await db
        .update(requests)
        .set({ status: "FAILED", error: "Missing to_email" })
        .where(eq(requests.id, r.id));
      failed += 1;
      continue;
    }

    try {
      if (r.sendFromMode === "disposable") {
        const apiKey = process.env.RESEND_API_KEY;
        const fromDomain = process.env.RESEND_FROM_DOMAIN;
        const fromName = process.env.RESEND_FROM_NAME ?? "SpamGoAway1000";

        if (!apiKey) throw new Error("Missing RESEND_API_KEY");
        if (!fromDomain) throw new Error("Missing RESEND_FROM_DOMAIN");

        const resendClient = new Resend(apiKey);
        const localPart = (r.fromEmail.split("@")[0] || "sgaw").replace(/[^a-zA-Z0-9._+-]/g, "");
        const from = `${fromName} <${localPart}@${fromDomain}>`;

        const result = await resendClient.emails.send({
          from,
          to: r.toEmail,
          subject: r.subject,
          text: r.body,
          replyTo: r.identityEmail,
        });

        const messageId = (() => {
          if (!result || typeof result !== "object") return "";
          if (!("data" in result)) return "";
          const data = (result as { data?: unknown }).data;
          if (!data || typeof data !== "object") return "";
          if (!("id" in data)) return "";
          return String((data as { id?: unknown }).id ?? "");
        })();

        await db
          .update(requests)
          .set({ status: "SENT", providerMessageId: messageId || null, error: null })
          .where(eq(requests.id, r.id));

        sent += 1;

      } else if (r.sendFromMode === "own" && transporter) {
        const info = await transporter.sendMail({
          from: r.fromEmail,
          to: r.toEmail,
          subject: r.subject,
          text: r.body,
          replyTo: r.identityEmail,
        });

        await db
          .update(requests)
          .set({ status: "SENT", providerMessageId: info.messageId, error: null })
          .where(eq(requests.id, r.id));

        sent += 1;
      } else {
        throw new Error("Invalid mode or missing credentials for processing.");
      }
    } catch (e) {
      console.error("Worker sending error:", e);
      await db
        .update(requests)
        .set({
          status: "FAILED",
          error: e instanceof Error ? e.message : String(e),
        })
        .where(eq(requests.id, r.id));

      failed += 1;
    }

    await sleep(perEmailMs);
  }

  return NextResponse.json({ processed: rows.length, sent, failed }, { status: 200 });
}
