import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { getSyntheticPatient } from "@/lib/patients";
import { recall } from "@/lib/memory";
import { generateClinicalAnalysis, type Language } from "@/lib/llm";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session || !session.consentGranted) {
    return NextResponse.json(
      { error: "Active synthetic patient session and explicit consent required." },
      { status: 403 }
    );
  }

  const patient = getSyntheticPatient(session.patientId);
  if (!patient) {
    return NextResponse.json({ error: "Unknown patient." }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      mode?: "doctor-summary" | "prescription-check";
      language?: Language;
      hospitalName?: string;
      input?: string;
    };

    const mode = body.mode === "prescription-check" ? "prescription-check" : "doctor-summary";
    const language: Language = body.language === "bn" ? "bn" : "en";
    const hospitalName = body.hospitalName?.trim() || "NRS Medical College";
    const input = body.input?.trim() || "";

    if (mode === "prescription-check" && !input) {
      return NextResponse.json(
        { error: "Enter a proposed prescription or test to check." },
        { status: 400 }
      );
    }

    // Recall BEFORE AI generation
    const cue = input || `${patient.primaryCondition} allergies medications tests visits`;
    const recalledMemory = await recall(session.patientId, cue);

    // Generate analysis using <memory> context; never save AI guesses back to memory
    const analysis = await generateClinicalAnalysis({
      mode,
      language,
      hospitalName,
      patientName: patient.name,
      currentComplaintOrRx: input || "Routine OPD follow-up",
      recalledMemory,
    });

    return NextResponse.json({
      mode,
      language,
      hospitalName,
      recalledMemory,
      analysis: analysis.output,
      alerts: analysis.alerts,
      provider: analysis.provider,
      model: analysis.model,
      fallbackReason: analysis.fallbackReason,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Clinical analysis failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
