export interface SyntheticPatient {
  id: string;
  name: string;
  age: number;
  dob: string;
  mrn: string;
  primaryCondition: string;
  seedNotes: string[];
}

export const SYNTHETIC_PATIENTS: SyntheticPatient[] = [
  {
    id: "synth_maya_01",
    name: "Maya Lin (Synthetic)",
    age: 42,
    dob: "1984-03-14",
    mrn: "SYNTH-1042",
    primaryCondition: "Type 2 Diabetes & Hypertension",
    seedNotes: [
      "Confirmed allergy: Penicillin (hives and facial swelling reported 2021).",
      "Current medication: Metformin 500mg twice daily with meals; Lisinopril 10mg once daily.",
      "Patient preference: Prefers morning appointments before 10:00 AM and SMS reminders.",
      "Last visit (2026-11-18): HbA1c was 7.1%, BP 128/78 mmHg. Advised continuing Metformin and Lisinopril.",
    ],
  },
  {
    id: "synth_arjun_02",
    name: "Arjun Mehta (Synthetic)",
    age: 58,
    dob: "1968-07-22",
    mrn: "SYNTH-2089",
    primaryCondition: "Atrial Fibrillation & Osteoarthritis",
    seedNotes: [
      "Confirmed allergy: Sulfa drugs (severe rash).",
      "Current medication: Apixaban 5mg twice daily; Atorvastatin 20mg at bedtime.",
      "Avoid NSAIDs (ibuprofen, naproxen) due to bleeding risk with Apixaban.",
      "Last visit (2026-11-25): INR not required on Apixaban; knee pain managed with acetaminophen 500mg PRN.",
    ],
  },
];

export function getSyntheticPatient(patientId: string): SyntheticPatient | undefined {
  return SYNTHETIC_PATIENTS.find((p) => p.id === patientId);
}

