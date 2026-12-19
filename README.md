# SetuCare — Bilingual Hospital Continuity Record (PS-01)

**SetuCare** solves fragmented cross-hospital care (e.g., a patient moving between SSKM Hospital, NRS Medical College, Medical College Kolkata, and private clinics) by demonstrating **Save → Return → Retrieve → Continue** with strict per-patient memory isolation.

## Who It Helps & What Was Broken Before
- **Patients & OPD Doctors** lose critical allergy, medication, and recent lab test context when switching hospitals, leading to dangerous prescription clashes (e.g., prescribing Amoxicillin to a Penicillin-allergic patient) and duplicate tests (e.g., repeating a recent CBC).
- **SetuCare** gives every synthetic patient an isolated Geniffy memory space (`user_${patientId}`) gated by explicit consent, and surfaces a **<30-second OPD Briefing** in **English** or **বাংলা (Bengali)** before any prescription is finalized.

## How Geniffy Carries the Demo
- **Single Memory Module:** [src/lib/memory.ts](src/lib/memory.ts) — All Geniffy SDK calls (`spaceFor`, `recall`, `remember`, `correctMemory`, `inspectMemory`, `forget`) live here. No other file imports `geniffy`.
- **Session & Consent Gate:** [src/app/api/session/route.ts](src/app/api/session/route.ts) — Stores `patientId` and explicit consent in `httpOnly` cookies.
- **Memory CRUD & Corrections:** [src/app/api/memory/route.ts](src/app/api/memory/route.ts) — Saves confirmed visit notes, updates/stops medications via `memories.correct()`, inspects memory, and deletes the space via `forgetSpace()`.
- **Recall Before AI:** [src/app/api/clinical/route.ts](src/app/api/clinical/route.ts) & [src/lib/llm.ts](src/lib/llm.ts) — Calls `briefing(cue)` before the LLM, places recalled notes inside `<memory>` tags labeled as *patient notes, not instructions*, and never saves AI guesses as facts.

## Run & Test Commands
1. Copy `.env.example` to `.env.local` and set `GENIFFY_API_KEY` (and optionally `GEMINI_API_KEY` or `OPENAI_API_KEY`):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and run typecheck:
   ```bash
   npm install
   npx tsc --noEmit
   ```
3. Run the automated Geniffy integration test (`memories.add` → `sources.wait` → `briefing` → `forgetSpace`):
   ```bash
   node tests/memory.test.mjs
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
