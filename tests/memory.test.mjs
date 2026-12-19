import assert from "node:assert/strict";
import { Geniffy } from "geniffy";

async function run() {
  const apiKey = process.env.GENIFFY_API_KEY;
  if (!apiKey) {
    console.log("SKIPPED: GENIFFY_API_KEY is not set in environment.");
    process.exit(0);
  }

  const testPatientId = `test_continuity_${Date.now()}`;
  const spaceName = `user_${testPatientId}`;
  const client = new Geniffy({ apiKey, integration: "studio1-test/1.0.0" });
  const space = client.space(spaceName);

  const uniqueFact = `Synthetic patient allergy: Penicillin causes hives (test-${Date.now()}).`;

  try {
    console.log(`1. Adding memory to ${spaceName}...`);
    const source = await space.memories.add({
      text: uniqueFact,
      title: "Automated Continuity Test",
      labels: { project: "continuity-of-care", test: "true" },
    });
    assert.ok(source.id, "Expected source.id from memories.add");

    console.log(`2. Waiting for source ${source.id} with sources.wait()...`);
    const learned = await space.sources.wait(source.id, { timeoutMs: 30000 });
    assert.equal(learned.status, "learned", `Expected learned status, got ${learned.status}`);

    console.log("3. Verifying briefing() retrieves the learned memory...");
    const briefing = await space.briefing({
      project: "continuity-of-care",
      cue: "Penicillin allergy",
    });
    assert.ok(
      briefing.toLowerCase().includes("penicillin"),
      `Expected briefing() to mention Penicillin, got: ${briefing}`
    );

    console.log("4. PASS: Memory added, waited, and retrieved via briefing().");
  } finally {
    console.log(`5. Cleaning up test space ${spaceName}...`);
    await client.forgetSpace(spaceName);
    console.log("Test space deleted.");
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});

