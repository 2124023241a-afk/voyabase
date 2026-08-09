import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(),
}));

import { createClient } from "@supabase/supabase-js";

import { getAuthedUser } from "@/lib/server-auth";
import { POST } from "./route";

const mockedCreateClient = vi.mocked(createClient);
const mockedGetAuthedUser = vi.mocked(getAuthedUser);

describe("POST /api/account/delete", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("returns 503 when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    const response = await POST(new Request("http://localhost/api/account/delete"));
    expect(response.status).toBe(503);
  });

  it("rejects requests without a valid user token", async () => {
    mockedGetAuthedUser.mockResolvedValue(null);

    const response = await POST(new Request("http://localhost/api/account/delete"));
    expect(response.status).toBe(401);
  });

  it("deletes the authenticated Supabase user", async () => {
    mockedGetAuthedUser.mockResolvedValue({ id: "user-1" });
    const deleteUser = vi.fn().mockResolvedValue({ error: null });
    mockedCreateClient.mockReturnValue({
      auth: {
        admin: { deleteUser },
      },
    } as unknown as ReturnType<typeof createClient>);

    const response = await POST(
      new Request("http://localhost/api/account/delete", {
        headers: { Authorization: "Bearer token" },
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(deleteUser).toHaveBeenCalledWith("user-1");
  });
});
