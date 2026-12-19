import { Geniffy, GeniffyError, type Memory, type Source } from "geniffy";

let sharedClient: Geniffy | null = null;

function getClient(): Geniffy {
  if (!sharedClient) {
    const apiKey = process.env.GENIFFY_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GENIFFY_API_KEY is not configured on the server. Set it in .env.local."
      );
    }
    sharedClient = new Geniffy({
      apiKey,
      integration: "studio1-continuity-care/1.0.0",
    });
  }
  return sharedClient;
}

function assertValidPatientId(patientId: string): string {
  const cleaned = patientId.trim();
  if (!cleaned || !/^[a-zA-Z0-9_-]{1,64}$/.test(cleaned)) {
    throw new Error("Invalid patientId for memory space scoping.");
  }
  return cleaned;
}

export function logGeniffyError(context: string, err: unknown): void {
  if (err instanceof GeniffyError) {
    console.error(
      `[GeniffyError] ${context} | status=${err.status ?? "n/a"} | code=${err.code ?? "n/a"} | X-Request-ID=${err.requestId ?? "n/a"} | message=${err.message}`
    );
    return;
  }
  console.error(`[MemoryError] ${context}`, err);
}

/**
 * Returns a Geniffy client strictly scoped to `user_${patientId}`.
 * Never call memory methods directly on the shared root client.
 */
export function spaceFor(patientId: string): Geniffy {
  const safeId = assertValidPatientId(patientId);
  return getClient().space(`user_${safeId}`);
}

export async function recall(
  patientId: string,
  cue?: string,
  project = "continuity-of-care"
): Promise<string> {
  try {
    const space = spaceFor(patientId);
    const briefing = await space.briefing({
      project,
      cue: cue?.trim() || undefined,
      budgetChars: 6000,
    });
    return briefing;
  } catch (err) {
    logGeniffyError(`recall(patientId=${patientId})`, err);
    throw err;
  }
}

export async function remember(
  patientId: string,
  text: string,
  opts?: {
    title?: string;
    labels?: Record<string, string>;
    wait?: boolean;
  }
): Promise<Source> {
  try {
    const space = spaceFor(patientId);
    const source = await space.memories.add({
      text,
      title: opts?.title ?? "Clinician/Patient Ground Truth Note",
      labels: {
        project: "continuity-of-care",
        ...(opts?.labels ?? {}),
      },
    });
    if (opts?.wait) {
      return await space.sources.wait(source.id, { timeoutMs: 30000 });
    }
    return source;
  } catch (err) {
    logGeniffyError(`remember(patientId=${patientId})`, err);
    throw err;
  }
}

export async function correctMemory(
  patientId: string,
  memoryId: number,
  correctedText: string
): Promise<void> {
  try {
    const space = spaceFor(patientId);
    await space.memories.correct(memoryId, correctedText);
  } catch (err) {
    logGeniffyError(`correctMemory(patientId=${patientId}, id=${memoryId})`, err);
    throw err;
  }
}

export async function inspectMemory(
  patientId: string,
  limit = 50
): Promise<{ memories: Memory[]; total: number; counts: Record<string, number> }> {
  try {
    const space = spaceFor(patientId);
    const page = await space.memories.list({ limit });
    return {
      memories: page.memories,
      total: page.total,
      counts: page.counts,
    };
  } catch (err) {
    logGeniffyError(`inspectMemory(patientId=${patientId})`, err);
    throw err;
  }
}

export async function forget(patientId: string): Promise<void> {
  try {
    const safeId = assertValidPatientId(patientId);
    await getClient().forgetSpace(`user_${safeId}`);
  } catch (err) {
    logGeniffyError(`forget(patientId=${patientId})`, err);
    throw err;
  }
}

