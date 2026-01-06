import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { requests } from "@/db/schema";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const identityEmail = url.searchParams.get("identityEmail");

  if (!identityEmail) {
    return NextResponse.json({ error: "Missing identityEmail" }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(requests)
    .where(eq(requests.identityEmail, identityEmail))
    .orderBy(desc(requests.createdAt))
    .limit(200);

  return NextResponse.json({ rows }, { status: 200 });
}
