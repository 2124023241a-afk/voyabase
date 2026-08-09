import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(),
}));

import { createClient } from "@supabase/supabase-js";

import { getAuthedUser } from "@/lib/server-auth";
import { GET } from "./route";

const mockedCreateClient = vi.mocked(createClient);
const mockedGetAuthedUser = vi.mocked(getAuthedUser);

describe("GET /api/plan", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("returns the demo free plan when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    const response = await GET(new Request("http://localhost/api/plan"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      source: "demo",
      plan: "free",
    });
  });

  it("rejects requests without a valid user token", async () => {
    mockedGetAuthedUser.mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/api/plan"));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      ok: false,
      code: "UNAUTHORIZED",
    });
  });

  it("returns the server-authoritative Pro plan", async () => {
    mockedGetAuthedUser.mockResolvedValue({ id: "user-1" });
    mockedCreateClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { plan: "pro" },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as ReturnType<typeof createClient>);

    const response = await GET(
      new Request("http://localhost/api/plan", {
        headers: { Authorization: "Bearer session-token" },
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      source: "server",
      plan: "pro",
    });
  });
});
