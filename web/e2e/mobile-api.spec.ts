import { createHash } from "node:crypto";
import { Keypair } from "@stellar/stellar-sdk";
import { expect, test, type APIRequestContext } from "@playwright/test";

const password = "ProofPay-Demo-Password-12";
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function login(request: APIRequestContext, username: string, value = password) {
  const response = await request.post("/api/v1/session/login", {
    data: { username, password: value, client: "mobile" },
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.access_token).toBeTruthy();
  return data;
}

test("staff provisions a first sponsor who changes their password before accessing projects", async ({ request }) => {
  const staff = bearer((await login(request, "demo-admin")).access_token);
  const username = `app-sponsor-${Date.now().toString(36)}`;
  const newUser = await request.post("/api/v1/admin/users", {
    headers: staff, data: { username, temporary_password: password },
  });
  expect(newUser.status()).toBe(201);
  const first = await login(request, username);
  expect(first.password_change_required).toBe(true);
  const headers = bearer(first.access_token);
  expect(await (await request.get("/api/v1/session", { headers })).json()).toEqual({
    authenticated: false, password_change_required: true,
  });
  expect((await request.get("/api/v1/programs", { headers })).status()).toBe(401);
  const next = "App-Changed-Password-456";
  const change = (current: string) => request.post("/api/v1/session/password", {
    headers, data: { current_password: current, new_password: next, confirm_password: next },
  });
  expect((await change("Incorrect-password")).status()).toBe(400);
  const changed = await change(password);
  expect(changed.status()).toBe(200);
  const changedSession = await changed.json();
  expect(changedSession.access_token).toBeTruthy();
  const account = bearer(changedSession.access_token);
  expect(await (await request.get("/api/v1/session", { headers: account })).json())
    .toMatchObject({ authenticated: true, username, is_staff: false });
  expect((await login(request, username, next)).password_change_required).toBe(false);
  expect((await request.post("/api/v1/admin/users", {
    headers: account, data: { username, temporary_password: password },
  })).status()).toBe(403);
  expect((await request.post("/api/v1/staff/sponsors", { headers: staff, data: { username } })).status()).toBe(200);
  expect(await (await request.get("/api/v1/session", { headers: account })).json())
    .toMatchObject({ authenticated: true, is_staff: false, can_create_program: true });
});

test("an accepted recipient can resume without a code and activate only after proving wallet ownership", async ({ request }) => {
  const sponsor = bearer((await login(request, "demo-sponsor")).access_token);
  const { programs: [program] } = await (await request.get("/api/v1/programs", { headers: sponsor })).json();
  const invite = await request.post(`/api/v1/programs/${program.id}/invites`, {
    headers: sponsor, data: { role: "RECIPIENT", label: "Synthetic Android recipient" },
  });
  expect(invite.status()).toBe(201);
  const { id, code } = await invite.json();
  const joined = await request.post("/api/v1/invites/redeem", {
    data: { code, username: `app-recipient-${Date.now().toString(36)}`, password },
  });
  expect(joined.status()).toBe(201);
  const headers = bearer((await joined.json()).access_token);
  const invitations = () => request.get("/api/v1/invites/mine", { headers });
  expect((await (await request.get("/api/v1/invites/mine", { headers: sponsor })).json()).invitations).toEqual([]);
  expect((await (await invitations()).json()).invitations).toEqual([
    { id, program_id: program.id, program_title: program.title, role: "RECIPIENT", status: "redeemed" },
  ]);
  const key = Keypair.random();
  const base = `/api/v1/invites/${id}`;
  const auth = await request.post(`${base}/wallet-challenge`, { headers, data: { public_wallet: key.publicKey() } });
  expect(auth.status()).toBe(200);
  const { message } = await auth.json();
  const signature = Buffer.from(key.sign(createHash("sha256").update(`Stellar Signed Message:\n${message}`).digest())).toString("base64");
  const proof = await request.post(`${base}/wallet-proof`, { headers, data: { public_wallet: key.publicKey(), signature } });
  expect(proof.status()).toBe(200);
  expect(await proof.json()).toEqual({ status: "active", program_id: program.id });
  expect((await (await invitations()).json()).invitations).toMatchObject([{ id, status: "active" }]);
  expect((await (await request.get("/api/v1/awards", { headers })).json()).awards).toEqual([]);
  expect((await request.get(`/api/v1/programs/${program.id}/export`, { headers })).status()).toBe(403);
  expect((await request.get(`/api/v1/programs/${program.id}/export`, { headers: sponsor })).status()).toBe(200);
});

test("staff without an award role has no award or evidence authority", async ({ request }) => {
  const headers = bearer((await login(request, "demo-admin")).access_token);
  expect((await (await request.get("/api/v1/awards", { headers })).json()).awards).toEqual([]);
  expect((await request.get(`/api/v1/evidence/${crypto.randomUUID()}/download`, { headers })).status()).toBe(404);
});

test("mobile roles finish the FakeRpc award lifecycle with private evidence", async ({ request }) => {
  const sponsor = bearer((await login(request, "demo-sponsor")).access_token);
  const recipient = bearer((await login(request, "demo-recipient-01")).access_token);
  const { awards: [award] } = await (await request.get("/api/v1/awards", { headers: recipient })).json();
  const path = `/api/v1/awards/${award.id}`;
  const prepare = (action: string, actor: Record<string, string>, version?: string, params = {}) =>
    request.post(`${path}/prepare/${action}`, {
      headers: { ...actor, "Idempotency-Key": crypto.randomUUID() },
      data: { params, ...(version ? { expected_version: version } : {}) },
    });
  const detail = async (headers: Record<string, string>) => {
    const response = await request.get(path, { headers });
    expect(response.status()).toBe(200);
    return response.json();
  };
  const submit = async (action: string, actor = sponsor, version?: string, params = {}) => {
    const result = await prepare(action, actor, version, params);
    expect(result.ok(), action).toBe(true);
    const operation = await result.json();
    expect(operation.preview).toMatchObject({ action, award_id: award.id, mode: "fakerpc" });
    const signed = await request.post(`/api/v1/operations/${operation.id}/submit`, {
      headers: actor, data: { signed_xdr: `SIGNED-${operation.unsigned_xdr}` },
    });
    expect(signed.status()).toBe(200);
    expect(await signed.json()).toMatchObject({ status: "CONFIRMED_SUCCESS", mode: "fakerpc" });
  };

  expect((await prepare("DEPLOY", recipient)).status()).toBe(403);
  await submit("DEPLOY");
  const deployed = await detail(sponsor);
  expect(deployed.award.contract_id).toBeTruthy();
  await submit("FUND", sponsor, deployed.award.version);
  const funded = await detail(recipient);
  expect(funded.award.status).toBe("FUNDED");
  await submit("EXTEND_TTL", recipient);

  const filenames = ["completion.pdf"];
  const begun = await request.post(`${path}/evidence/begin`, {
    headers: recipient,
    data: {
      explanation: "Synthetic fixture records completion of the bench repair.",
      source_ref: "Synthetic inspection log",
      expected_revision: 0, filenames, content_types: ["application/pdf"],
    },
  });
  expect(begun.ok()).toBe(true);
  const { reservation_id, uploads: [upload] } = await begun.json();
  const pdf = Buffer.from("%PDF-1.4\n% Synthetic completion fixture\n%%EOF");
  expect((await request.put(upload.signedUrl, {
    headers: { "Content-Type": "application/pdf" }, data: pdf,
  })).ok()).toBe(true);
  expect((await request.post(`${path}/evidence/finalize`, {
    headers: recipient, data: { reservation_id, filenames },
  })).ok()).toBe(true);
  const updated = await detail(recipient);
  const [evidence] = updated.evidence;
  await submit("SUBMIT", recipient, updated.award.version, { evidence_id: evidence.id });

  const verifier = bearer((await login(request, "demo-verifier")).access_token);
  const download = `/api/v1/evidence/${evidence.files[0].id}/download`;
  const ownEvidence = await request.get(download, { headers: verifier });
  expect(ownEvidence.status()).toBe(200);
  expect(await ownEvidence.body()).toEqual(pdf);
  const unrelated = bearer((await login(request, "demo-recipient-02")).access_token);
  expect((await request.get(download, { headers: unrelated })).status()).toBe(404);

  const submitted = await detail(verifier);
  const review = await request.post(`${path}/review`, {
    headers: verifier, data: {
      action: "APPROVE", evidence_id: evidence.id, expected_version: submitted.award.version,
      rationale: "Synthetic inspection verified the work.",
      source_confirmed: true, source_check_method: "Synthetic inspection log",
    },
  });
  expect(review.status()).toBe(201);
  await submit("APPROVE", verifier, submitted.award.version);
  await submit("PAY", sponsor, (await detail(sponsor)).award.version);
  expect((await detail(recipient)).award.status).toBe("PAID");
});

test("concurrent login failures remain throttled", async ({ request }) => {
  const username = `missing-${Date.now().toString(36)}`;
  const responses = await Promise.all(Array.from({ length: 8 }, (_, i) => request.post("/api/v1/session/login", {
    headers: { "X-Forwarded-For": `192.0.2.${i + 1}` },
    data: { username, password: "Wrong-test-password-123", client: "mobile" },
  })));
  const statuses = responses.map((response) => response.status());
  expect(statuses.filter((status) => status === 400)).toHaveLength(5);
  expect(statuses.filter((status) => status === 429)).toHaveLength(3);
});
