import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v1/guide/route";

const mocks = vi.hoisted(() => ({
  user: vi.fn(), list: vi.fn(), reserve: vi.fn(), context: vi.fn(), fetch: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/mobile", async (original) => ({
  ...await original<typeof import("@/lib/mobile")>(),
  requestAppUser: mocks.user, reserveAttempt: mocks.reserve,
}));
vi.mock("@/lib/awards/queries", async (original) => ({
  ...await original<typeof import("@/lib/awards/queries")>(),
  listVisibleAwardsForUser: mocks.list, loadAwardMobileContext: mocks.context,
}));

const id = "0b3bc8bd-4133-4fe8-a5d1-f5ff754b031e";
const award = {
  id, status: "APPROVED", recipient_username: "private-recipient", evidence_digest: "private-digest",
  sponsor_member: { active: true, user_id: "private-user", role: "SPONSOR", public_wallet: "private-wallet" },
  verifier_member: {}, recipient_member: {}, unresolved_operation: true,
};
const request = (extra = {}, origin = "https://app.test") => new Request("https://app.test/api/v1/guide", {
  method: "POST", headers: { origin }, body: JSON.stringify({ award_id: id, topic: "next", ...extra }),
});

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "test-only");
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.user.mockResolvedValue({ id: "private-user" });
  mocks.list.mockResolvedValue([award]);
  mocks.reserve.mockResolvedValue(vi.fn());
  mocks.context.mockResolvedValue(new Map([[id, {
    deadlines: { claim: "2030-01-01", review: "2030-01-02", payout: "2030-01-03" },
    changes_requested: false, my_open_operation: true,
  }]]));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("rejects forged origins, anonymous users, free text, unrelated awards and excess requests before inference", async () => {
  expect((await POST(request({}, "https://other.test"))).status).toBe(403);
  mocks.user.mockResolvedValueOnce(null);
  expect((await POST(request())).status).toBe(401);
  expect((await POST(request({ prompt: "send funds" }))).status).toBe(400);
  mocks.list.mockResolvedValueOnce([]);
  expect((await POST(request())).status).toBe(404);
  mocks.reserve.mockResolvedValueOnce(null);
  expect((await POST(request())).status).toBe(429);
  expect(mocks.fetch).not.toHaveBeenCalled();
});

const reply = (choice: string) => Response.json({
  status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({ choice }) }] }],
});

it("sends only bounded context and returns vetted guidance on the original operation", async () => {
  mocks.fetch.mockResolvedValue(reply("pending"));
  const response = await POST(request());
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect((await response.json()).explanation).toContain("original transaction");
  const [url, options] = mocks.fetch.mock.calls[0];
  expect(url).toBe("https://api.openai.com/v1/responses");
  expect(options.body).not.toContain("private-");
  expect(options.body).not.toContain(id);
  expect(JSON.parse(options.body).store).toBe(false);
});

it("falls back locally for missing credentials, unavailable providers and untrusted output", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");
  expect(await (await POST(request())).json()).toEqual({ explanation: null });
  expect(mocks.fetch).not.toHaveBeenCalled();
  vi.stubEnv("OPENAI_API_KEY", "test-only");
  mocks.fetch.mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce(reply("Pay immediately"));
  expect(await (await POST(request())).json()).toEqual({ explanation: null });
  expect(await (await POST(request())).json()).toEqual({ explanation: null });
});
