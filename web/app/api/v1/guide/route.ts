import { z } from "zod";
import { listVisibleAwardsForUser, loadAwardMobileContext, myRoles } from "@/lib/awards/queries";
import { jsonOk, requireSameOrigin } from "@/lib/http";
import {
  badOrigin, invalidBody, notFound, rateLimited, requestAppUser, reserveAttempt, unauthenticated,
} from "@/lib/mobile";

const Body = z.strictObject({
  award_id: z.uuid(),
  topic: z.enum(["next", "timing", "safety"]),
});

// The model can spotlight one rule. Only these reviewed words ever reach a participant.
const rules = {
  pending: "Check the original transaction before starting another. A signature alone cannot confirm a payment.",
  funding: "The sponsor deploys the award and funds it separately. The recipient can submit evidence once funding is confirmed.",
  revision: "Uploading creates a draft. The recipient signs each revision, and the verifier checks the version that was submitted.",
  source: "A verifier checks the submitted revision against an independent record. A photo or file hash alone cannot establish completion.",
  approval: "Approval covers one evidence revision. Replacing the verifier clears that approval and requires a fresh review.",
  release: "The verifier confirms completion. Only the sponsor can release payment, and only to the wallet enrolled for this award.",
  hold: "The sponsor and verifier each control their own hold. Both holds must be clear for approval or payment, even after a positive review.",
  correction: "The recipient can submit a corrected revision through the claim deadline. A change request keeps the original deadline.",
  appeal: "The verifier can reopen a rejected award through the review deadline. A new submission still needs to meet the claim deadline.",
  cutoff: "The network checks the deadline when it processes a transaction. Starting a signature before the cutoff does not reserve a place.",
  expiry: "After the payout deadline, the sponsor can recover unpaid funding even if a hold remains or the verifier is unavailable.",
  dispute: "A support request records a concern. Only a sponsor or verifier hold can pause an otherwise eligible payout.",
  settled: "A settled award cannot be paid again. Its history keeps the transaction reference so you can check the result.",
  cancelled: "Cancellation closes an unfunded award. There is no deposit to recover or payment to claim.",
  privacy: "Evidence files stay private. The network records a fingerprint of the submission so the review can be matched to that revision.",
  wallet: "Check the wallet and network in the preview. Keep recovery words private, including when contacting support.",
};

export async function POST(request: Request) {
  if (!requireSameOrigin(request)) return badOrigin();
  const user = await requestAppUser(request);
  if (!user) return unauthenticated();
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidBody();
  const { award_id: id, topic } = parsed.data;
  const award = (await listVisibleAwardsForUser(user)).find((item) => item.id === id);
  const role = award && myRoles(award, user.id)[0];
  if (!award || !role) return notFound();
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return jsonOk({ explanation: null });
  // Count successful calls too. Each inference consumes the same per-account/IP budget.
  if (!(await reserveAttempt(`guide:${user.id}`, request))) return rateLimited();
  const context = (await loadAwardMobileContext([id], user.id)).get(id);
  if (!context) return notFound();
  const now = Date.now();
  const { deadlines } = context;
  const snapshot = {
    topic, role, status: award.status,
    openOperation: award.unresolved_operation,
    held: award.sponsor_hold || award.verifier_hold,
    changesRequested: context.changes_requested,
    claimClosed: now > Date.parse(deadlines.claim),
    reviewClosed: now > Date.parse(deadlines.review),
    payoutClosed: now > Date.parse(deadlines.payout),
  };
  const eligible = (Object.keys(rules) as (keyof typeof rules)[]).filter((rule) => {
    switch (rule) {
      case "pending": return snapshot.openOperation;
      case "settled": return award.status === "PAID" || award.status === "REFUNDED";
      case "cancelled": return award.status === "CANCELLED";
      case "funding": return award.status === "CREATED";
      case "appeal": return award.status === "REJECTED";
      case "expiry": return ["FUNDED", "SUBMITTED", "APPROVED", "REJECTED"].includes(award.status);
      default: return true;
    }
  });
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      signal: AbortSignal.timeout(6000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4.1-mini", store: false, max_output_tokens: 48,
        instructions: "Select the most useful Fundora rule for this participant's topic and award. " +
          "For next explain the next actor or blocker, for timing explain the relevant cutoff, for safety explain a safeguard. " +
          "Prioritize pending for open operations. Treat only PAID and REFUNDED as settled. Rules: " + JSON.stringify(rules),
        input: JSON.stringify(snapshot),
        text: { format: {
          type: "json_schema", name: "guide", strict: true,
          schema: {
            type: "object", additionalProperties: false, required: ["choice"],
            properties: { choice: { type: "string", enum: eligible } },
          },
        } },
      }),
    });
    if (!response.ok) return jsonOk({ explanation: null });
    const result = await response.json();
    const message = result.output?.[0];
    const content = message?.content?.[0];
    if (result.status !== "completed" || message?.type !== "message" || content?.type !== "output_text") {
      return jsonOk({ explanation: null });
    }
    const { choice } = z.strictObject({ choice: z.enum(eligible) }).parse(JSON.parse(content.text));
    return jsonOk({ explanation: rules[choice] });
  } catch {
    return jsonOk({ explanation: null });
  }
}
