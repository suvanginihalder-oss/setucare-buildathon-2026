import { cookies } from "next/headers";
import { getSyntheticPatient } from "./patients";

const PATIENT_COOKIE = "cc_patient_id";
const CONSENT_COOKIE = "cc_consent_granted";

export interface SessionState {
  patientId: string;
  consentGranted: boolean;
}

export async function getServerSession(): Promise<SessionState | null> {
  const store = await cookies();
  const patientId = store.get(PATIENT_COOKIE)?.value;
  const consent = store.get(CONSENT_COOKIE)?.value === "true";

  if (!patientId || !getSyntheticPatient(patientId)) {
    return null;
  }
  return {
    patientId,
    consentGranted: consent,
  };
}

export function cookieNames() {
  return { PATIENT_COOKIE, CONSENT_COOKIE };
}

