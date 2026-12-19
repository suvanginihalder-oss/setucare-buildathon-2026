import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import {
  correctMemory,
  forget,
  inspectMemory,
  remember,
} from "@/lib/memory";

async function requireConsentedSession() {
  const session = await getServerSession();
  if (!session || !session.consentGranted) {
    return null;
  }
  return session;
}

export async function GET() {
  const session = await requireConsentedSession();
  if (!session) {
    return NextResponse.json(
      { error: "Active synthetic patient session and explicit consent required." },
      { status: 403 }
    );
  }

  try {
    const data = await inspectMemory(session.patientId);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect memory.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const session = await requireConsentedSession();
  if (!session) {
    return NextResponse.json(
      { error: "Active synthetic patient session and explicit consent required." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      category?: string;
      wait?: boolean;
    };
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json(
        { error: "Ground-truth note text is required." },
        { status: 400 }
      );
    }

    const source = await remember(session.patientId, text, {
      title: body.category ? `Confirmed ${body.category}` : "Confirmed Clinical Note",
      labels: {
        category: body.category || "clinical-note",
        confirmed: "true",
      },
      wait: Boolean(body.wait),
    });

    return NextResponse.json({ source });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save memory.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PATCH(req: Request) {
  const session = await requireConsentedSession();
  if (!session) {
    return NextResponse.json(
      { error: "Active synthetic patient session and explicit consent required." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as { id?: number; text?: string };
    if (typeof body.id !== "number" || !body.text?.trim()) {
      return NextResponse.json(
        { error: "Numeric memory id and corrected text are required." },
        { status: 400 }
      );
    }

    await correctMemory(session.patientId, body.id, body.text.trim());
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to correct memory.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function DELETE() {
  const session = await requireConsentedSession();
  if (!session) {
    return NextResponse.json(
      { error: "Active synthetic patient session and explicit consent required." },
      { status: 403 }
    );
  }

  try {
    await forget(session.patientId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to forget patient space.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

