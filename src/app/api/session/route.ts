import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cookieNames, getServerSession } from "@/lib/session";
import { getSyntheticPatient, SYNTHETIC_PATIENTS } from "@/lib/patients";
import { remember } from "@/lib/memory";

export async function GET() {
  const session = await getServerSession();
  return NextResponse.json({
    session,
    patients: SYNTHETIC_PATIENTS.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      dob: p.dob,
      mrn: p.mrn,
      primaryCondition: p.primaryCondition,
    })),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      patientId?: string;
      consentGranted?: boolean;
      seedBaseline?: boolean;
    };

    const patient = body.patientId ? getSyntheticPatient(body.patientId) : undefined;
    if (!patient) {
      return NextResponse.json(
        { error: "Invalid synthetic patientId." },
        { status: 400 }
      );
    }

    const consentGranted = Boolean(body.consentGranted);
    const store = await cookies();
    const { PATIENT_COOKIE, CONSENT_COOKIE } = cookieNames();

    store.set(PATIENT_COOKIE, patient.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    store.set(CONSENT_COOKIE, consentGranted ? "true" : "false", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    let seeded = 0;
    if (consentGranted && body.seedBaseline) {
      for (const note of patient.seedNotes) {
        await remember(patient.id, note, {
          title: `Baseline Synthetic Record (${patient.mrn})`,
          labels: { kind: "baseline", source: "synthetic-ehr" },
          wait: false,
        });
        seeded += 1;
      }
    }

    return NextResponse.json({
      session: { patientId: patient.id, consentGranted },
      seeded,
    });
  } catch (err) {
    console.error("[SessionRouteError]", err);
    return NextResponse.json(
      { error: "Failed to update session/consent." },
      { status: 500 }
    );
  }
}

