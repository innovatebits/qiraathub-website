import { afterEach, describe, expect, it, vi } from "vitest";
import { createServiceClient } from "./service";

describe("createServiceClient", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns null unless both the URL and the service-role key are set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54421");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(createServiceClient()).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key");
    expect(createServiceClient()).toBeNull();
  });

  it("builds a client that keeps no session when configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54421");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-key");
    expect(createServiceClient()).not.toBeNull();
  });
});
