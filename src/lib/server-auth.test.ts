import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAuthedUser } from "./server-auth";

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(),
}));

import { createClient } from "@supabase/supabase-js";

const mockedCreateClient = vi.mocked(createClient);

describe("getAuthedUser", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("returns null when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const request = new Request("http://localhost", {
      headers: { Authorization: "Bearer token" },
    });

    await expect(getAuthedUser(request)).resolves.toBeNull();
    expect(mockedCreateClient).not.toHaveBeenCalled();
  });

  it("returns null when no bearer token is present", async () => {
    await expect(getAuthedUser(new Request("http://localhost"))).resolves.toBeNull();
    expect(mockedCreateClient).not.toHaveBeenCalled();
  });

  it("returns the authenticated user id and email", async () => {
    mockedCreateClient.mockReturnValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: "user-1", email: "nomad@example.com" } },
          error: null,
        }),
      },
    } as unknown as ReturnType<typeof createClient>);

    const result = await getAuthedUser(
      new Request("http://localhost", {
        headers: { Authorization: "Bearer session-token" },
      }),
    );

    expect(result).toEqual({
      id: "user-1",
      email: "nomad@example.com",
    });
    expect(mockedCreateClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "service-key",
    );
  });

  it("returns null when the token is invalid", async () => {
    mockedCreateClient.mockReturnValue({
      auth: {
        getUser: async () => ({
          data: { user: null },
          error: new Error("invalid token"),
        }),
      },
    } as unknown as ReturnType<typeof createClient>);

    await expect(
      getAuthedUser(
        new Request("http://localhost", {
          headers: { Authorization: "Bearer bad-token" },
        }),
      ),
    ).resolves.toBeNull();
  });
});
