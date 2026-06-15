import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { db, users } from "@wmcp/db";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  const { email, password } = (await req.json()) as {
    email: string;
    password: string;
  };

  if (!email || !password || password.length < 8) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const passwordHash = await hash(password, 12);
  await db.insert(users).values({ email, passwordHash });

  return NextResponse.json({ success: true }, { status: 201 });
}
