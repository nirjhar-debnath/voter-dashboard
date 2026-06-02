import { NextRequest, NextResponse } from "next/server";
import { retryFile } from "@/lib/jobs";

export const runtime = "nodejs";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  retryFile(id);
  return NextResponse.json({ ok: true });
}
