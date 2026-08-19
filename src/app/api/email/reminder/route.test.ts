import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

import { getAuthedUser } from "@/lib/server-auth";
import { POST } from "./route";

const mockedGetAuthedUser = vi.mocked(getAuthedUser);

describe("POST /api/email/reminder", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "Voyabase <reminders@voyabase.dev>");
    mockedGetAuthedUser.mockResolvedValue({
      id: "user-1",
      email: "nomad@example.com",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("sends reminders only to the authenticated user email", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      new Request("http://localhost/api/email/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: "attacker@example.com",
          subject: "Tax reminder",
          text: "Summary",
        }),
      }),
    );

    expect(response.status).toBe(200);
    const [, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(String(init?.body)) as { to?: string };
    expect(payload.to).toBe("nomad@example.com");
  });
});
