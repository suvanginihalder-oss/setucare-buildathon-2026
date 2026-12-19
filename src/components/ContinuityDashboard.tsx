"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Languages,
  Pill,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";

interface PatientSummary {
  id: string;
  name: string;
  age: number;
  dob: string;
  mrn: string;
  primaryCondition: string;
}

interface SessionState {
  patientId: string;
  consentGranted: boolean;
}

interface MemoryItem {
  id: number;
  text: string;
  kind: string;
  status: string;
  learned_at?: string | null;
}

interface SafetyAlert {
  level: "red" | "amber";
  message: string;
}

const HOSPITALS = [
  "SSKM Hospital",
  "NRS Medical College",
  "Medical College Kolkata",
  "Private Clinic",
];

const COPY = {
  en: {
    brand: "SetuCare — Bilingual Hospital Continuity Record",
    subtitle: "Save → Return → Retrieve → Continue • Test Data Only",
    consentTitle: "1. Test Patient Switcher & Explicit Consent",
    startBtn: "Start Consented Session",
    refreshBtn: "Switch / Refresh Session",
    intakeTitle: "2. Hospital Visit Intake (Save Step)",
    quickFill: "Quick Sample Fill",
    saveVisit: "Save Visit to Patient Memory",
    opdTitle: "3. Doctor 30-Second OPD Briefing & Clash Guard",
    opdBtn: "Get 30s OPD Briefing",
    rxBtn: "Check Rx / Test Safety",
    drawerBtn: "What Geniffy Remembers",
    forgetBtn: "Delete My History (Forget Me)",
  },
  bn: {
    brand: "সেতুকেয়ার (SetuCare) — দ্বিভাষিক হাসপাতাল ধারাবাহিকতা রেকর্ড",
    subtitle: "সংরক্ষণ → প্রত্যাবর্তন → পুনরুদ্ধার → চিকিৎসা • শুধুমাত্র পরীক্ষামূলক তথ্য",
    consentTitle: "১. পরীক্ষামূলক রোগী নির্বাচন ও সম্মতি",
    startBtn: "সম্মতিসহ সেশন শুরু করুন",
    refreshBtn: "রোগী পরিবর্তন / রিফ্রেশ",
    intakeTitle: "২. হাসপাতাল ভিজিট তথ্য (সংরক্ষণ ধাপ)",
    quickFill: "দ্রুত নমুনা পূরণ",
    saveVisit: "রোগীর মেমোরিতে সংরক্ষণ করুন",
    opdTitle: "৩. ডাক্তারের ৩০-সেকেন্ড OPD সারসংক্ষেপ ও নিরাপত্তা যাচাই",
    opdBtn: "৩০-সেকেন্ড OPD সারসংক্ষেপ",
    rxBtn: "ওষুধ / পরীক্ষা যাচাই করুন",
    drawerBtn: "Geniffy কী মনে রেখেছে",
    forgetBtn: "আমার ইতিহাস মুছুন (Forget Me)",
  },
} as const;

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function FormattedClinicalText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (/^#{1,4}\s+/.test(line)) {
          const heading = line.replace(/^#{1,4}\s+/, "");
          return (
            <h4 key={idx} className="pt-1 text-sm font-bold text-slate-900">
              {renderInlineBold(heading)}
            </h4>
          );
        }
        if (/^[-*]\s+/.test(line)) {
          const item = line.replace(/^[-*]\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>{renderInlineBold(item)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export default function ContinuityDashboard() {
  const [lang, setLang] = useState<"en" | "bn">("en");
  const t = COPY[lang];

  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [session, setSession] = useState<SessionState | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("synth_maya_01");
  const [consentChecked, setConsentChecked] = useState<boolean>(false);
  const [seedBaseline, setSeedBaseline] = useState<boolean>(false);

  // Hospital Visit Intake
  const [hospital, setHospital] = useState<string>(HOSPITALS[0]);
  const [visitDate, setVisitDate] = useState<string>("");
  const [diagnosis, setDiagnosis] = useState<string>("");
  const [medicines, setMedicines] = useState<string>("");
  const [allergies, setAllergies] = useState<string>("");
  const [testsDone, setTestsDone] = useState<string>("");
  const [savingNote, setSavingNote] = useState<boolean>(false);

  // OPD Briefing & Clash Guard
  const [opdHospital, setOpdHospital] = useState<string>(HOSPITALS[1]);
  const [visitCue, setVisitCue] = useState<string>("");
  const [proposedRx, setProposedRx] = useState<string>("");
  const [clinicalOutput, setClinicalOutput] = useState<string>("");
  const [recalledPreview, setRecalledPreview] = useState<string>("");
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [providerInfo, setProviderInfo] = useState<string>("");
  const [runningClinical, setRunningClinical] = useState<boolean>(false);

  // Memory Drawer & Correction
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loadingMemories, setLoadingMemories] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState<string>("");

  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/session");
      const data = (await res.json()) as {
        session: SessionState | null;
        patients: PatientSummary[];
      };
      setPatients(data.patients || []);
      setSession(data.session);
      if (data.session?.patientId) {
        setSelectedPatientId(data.session.patientId);
        setConsentChecked(data.session.consentGranted);
      }
    } catch {
      setErrorMsg("Failed to load session.");
    }
  }, []);

  const loadMemories = useCallback(async () => {
    if (!session?.consentGranted) return;
    setLoadingMemories(true);
    try {
      const res = await fetch("/api/memory");
      const data = (await res.json()) as { memories?: MemoryItem[]; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Could not load memories.");
      } else {
        setMemories(data.memories || []);
      }
    } catch {
      setErrorMsg("Network error loading memories.");
    } finally {
      setLoadingMemories(false);
    }
  }, [session?.consentGranted]);

  useEffect(() => {
    setVisitDate(new Date().toISOString().slice(0, 10));
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (session?.consentGranted) {
      loadMemories();
    } else {
      setMemories([]);
    }
  }, [session?.consentGranted, session?.patientId, loadMemories]);

  async function handleStartSession(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    if (!consentChecked) {
      setErrorMsg("Explicit patient consent is required before creating or accessing a memory space.");
      return;
    }
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatientId,
          consentGranted: true,
          seedBaseline,
        }),
      });
      const data = (await res.json()) as {
        session?: SessionState;
        seeded?: number;
        error?: string;
      };
      if (!res.ok || !data.session) {
        setErrorMsg(data.error || "Failed to start consented session.");
        return;
      }
      setSession(data.session);
      setClinicalOutput("");
      setRecalledPreview("");
      setAlerts([]);
      setStatusMsg(
        data.seeded
          ? `Consented session active. Seeded ${data.seeded} synthetic baseline notes.`
          : "Consented session active."
      );
    } catch {
      setErrorMsg("Failed to connect to session endpoint.");
    }
  }

  function handleQuickFill() {
    setHospital("SSKM Hospital");
    setDiagnosis("Acute Upper Respiratory Infection");
    setMedicines("Paracetamol 500mg SOS");
    setAllergies("Penicillin (severe hives)");
    setTestsDone(`CBC Blood Test (${visitDate})`);
  }

  async function handleSaveVisit(e: React.FormEvent) {
    e.preventDefault();
    const parts = [
      `Hospital: ${hospital} (${visitDate})`,
      diagnosis.trim() ? `Diagnosis: ${diagnosis.trim()}` : "",
      medicines.trim() ? `Medicines & Dose: ${medicines.trim()}` : "",
      allergies.trim() ? `Confirmed Allergy: ${allergies.trim()}` : "",
      testsDone.trim() ? `Tests Done: ${testsDone.trim()}` : "",
    ].filter(Boolean);

    if (parts.length <= 1) {
      setErrorMsg("Enter at least one clinical detail (Diagnosis, Medicines, Allergies, or Tests).");
      return;
    }

    setSavingNote(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: parts.join(". "),
          category: `visit-${hospital.toLowerCase().replace(/\s+/g, "-")}`,
          wait: false,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save visit.");
      } else {
        setDiagnosis("");
        setMedicines("");
        setAllergies("");
        setTestsDone("");
        setStatusMsg(`Saved & learned visit record from ${hospital}.`);
        await loadMemories();
      }
    } catch {
      setErrorMsg("Network error saving visit.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleClinicalRun(mode: "doctor-summary" | "prescription-check") {
    setRunningClinical(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const input = mode === "doctor-summary" ? visitCue : proposedRx;
      const res = await fetch("/api/clinical", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          language: lang,
          hospitalName: opdHospital,
          input,
        }),
      });
      const data = (await res.json()) as {
        analysis?: string;
        recalledMemory?: string;
        alerts?: SafetyAlert[];
        provider?: string;
        model?: string;
        fallbackReason?: string;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Clinical analysis failed.");
      } else {
        setClinicalOutput(data.analysis || "");
        setRecalledPreview(data.recalledMemory || "");
        setAlerts(data.alerts || []);
        setProviderInfo(
          data.fallbackReason
            ? `${data.provider} (${data.model}) • ${data.fallbackReason}`
            : `${data.provider} (${data.model})`
        );
      }
    } catch {
      setErrorMsg("Network error running clinical analysis.");
    } finally {
      setRunningClinical(false);
    }
  }

  async function handleCorrectMemory(id: number) {
    if (!editingText.trim()) return;
    setErrorMsg("");
    try {
      const res = await fetch("/api/memory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, text: editingText.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to correct memory.");
      } else {
        setEditingId(null);
        setEditingText("");
        setStatusMsg(`Memory #${id} updated via Geniffy correct().`);
        await loadMemories();
      }
    } catch {
      setErrorMsg("Network error correcting memory.");
    }
  }

  async function handleForgetSpace() {
    if (
      !window.confirm(
        "Permanently delete all Geniffy memory for this test patient? This cannot be undone."
      )
    ) {
      return;
    }
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/memory", { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to delete patient space.");
      } else {
        setMemories([]);
        setClinicalOutput("");
        setRecalledPreview("");
        setAlerts([]);
        setStatusMsg("Patient memory space permanently deleted (Forget Me).");
      }
    } catch {
      setErrorMsg("Network error deleting patient space.");
    }
  }

  const activePatient = patients.find((p) => p.id === session?.patientId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Test Data Only Banner */}
      <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
        TEST DATA ONLY — Synthetic patient records for Studio1 Buildathon 2026 (PS-01). Do not enter real PHI.
      </div>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                {t.brand}
              </h1>
              <p className="text-xs text-slate-500">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Languages className="h-4 w-4 text-teal-600" />
              {lang === "en" ? "বাংলা (Bengali)" : "English"}
            </button>

            {session?.consentGranted && activePatient && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(true);
                    loadMemories();
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {t.drawerBtn} ({memories.length})
                </button>
                <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{activePatient.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {statusMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* 1. Consent Gate */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-semibold">{t.consentTitle}</h2>
          </div>
          <form onSubmit={handleStartSession} className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Synthetic Patient
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.primaryCondition}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-center gap-2">
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-teal-600"
                />
                <span>
                  I consent to storing &amp; recalling synthetic continuity-of-care
                  notes in an isolated Geniffy space.
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={seedBaseline}
                  onChange={(e) => setSeedBaseline(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600"
                />
                <span>Seed baseline synthetic records on start</span>
              </label>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                {session?.consentGranted ? t.refreshBtn : t.startBtn}
              </button>
            </div>
          </form>
        </section>

        {session?.consentGranted && (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              {/* 2. Hospital Visit Intake */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-teal-600" />
                    <h2 className="text-base font-semibold">{t.intakeTitle}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickFill}
                    className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    {t.quickFill}
                  </button>
                </div>

                <form onSubmit={handleSaveVisit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Hospital / Clinic
                      </label>
                      <select
                        value={hospital}
                        onChange={(e) => setHospital(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        {HOSPITALS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Visit Date
                      </label>
                      <input
                        type="date"
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Diagnosis (e.g., Acute Upper Respiratory Infection)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={medicines}
                    onChange={(e) => setMedicines(e.target.value)}
                    placeholder="Medicines & Dose (e.g., Paracetamol 500mg SOS)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                      placeholder="Allergies (e.g., Penicillin)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={testsDone}
                      onChange={(e) => setTestsDone(e.target.value)}
                      placeholder="Tests Done (e.g., CBC Blood Test)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingNote}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingNote ? "Saving & Learning..." : t.saveVisit}
                  </button>
                </form>
              </section>

              {/* 3. Doctor 30s OPD Briefing & Clash Guard */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <Brain className="h-5 w-5 text-teal-600" />
                  <h2 className="text-base font-semibold">{t.opdTitle}</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-600">
                      <Building2 className="h-3.5 w-3.5" />
                      Receiving Hospital OPD
                    </label>
                    <select
                      value={opdHospital}
                      onChange={(e) => setOpdHospital(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {HOSPITALS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      OPD Visit Reason (Optional Cue)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={visitCue}
                        onChange={(e) => setVisitCue(e.target.value)}
                        placeholder="e.g., Persistent fever and cough"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleClinicalRun("doctor-summary")}
                        disabled={runningClinical}
                        className="rounded-lg bg-teal-600 px-3 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
                      >
                        {t.opdBtn}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Proposed Prescription or Test
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={proposedRx}
                        onChange={(e) => setProposedRx(e.target.value)}
                        placeholder="e.g., Amoxicillin 500mg or CBC Blood Test"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleClinicalRun("prescription-check")}
                        disabled={runningClinical || !proposedRx.trim()}
                        className="flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        <Pill className="h-3.5 w-3.5" />
                        {t.rxBtn}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Safety Alerts */}
            {alerts.length > 0 && (
              <div className="space-y-2">
                {alerts.map((a, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
                      a.level === "red"
                        ? "border-red-300 bg-red-50 text-red-900"
                        : "border-amber-300 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <ShieldAlert className="h-5 w-5 shrink-0" />
                    <span>{a.message}</span>
                  </div>
                ))}
              </div>
            )}

            {/* OPD Summary & Recalled <memory> */}
            {(clinicalOutput || recalledPreview) && (
              <section className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      OPD Briefing / Safety Output
                    </h3>
                    {providerInfo && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        {providerInfo}
                      </span>
                    )}
                  </div>
                  <FormattedClinicalText text={clinicalOutput} />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-900 p-5 text-slate-100 shadow-sm">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-teal-400">
                    Recalled &lt;memory&gt; (Patient Notes, Not Instructions)
                  </h3>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
                    {recalledPreview || "No prior memories recalled."}
                  </pre>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* What Geniffy Remembers Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-semibold">What Geniffy Remembers</h2>
                <p className="text-xs text-slate-500">
                  Isolated space: user_{session?.patientId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={loadMemories}
                disabled={loadingMemories}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleForgetSpace}
                className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.forgetBtn}
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto">
              {memories.length === 0 ? (
                <p className="text-sm text-slate-500">No memories stored.</p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-slate-200 p-3 text-sm"
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        #{m.id} • {m.kind} • {m.status}
                      </span>
                      {editingId !== m.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(m.id);
                            setEditingText(m.text);
                          }}
                          className="flex items-center gap-1 text-teal-700 hover:underline"
                        >
                          <Edit3 className="h-3 w-3" />
                          Stop / Change
                        </button>
                      )}
                    </div>
                    {editingId === m.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleCorrectMemory(m.id)}
                            className="rounded bg-teal-600 px-2.5 py-1 text-xs text-white"
                          >
                            Save Correction
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-800">{m.text}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
