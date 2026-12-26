import {
  axiosInstance,
  customInstance,
  setAccessToken,
  setRefreshHandler,
} from "@/api/axios-instance";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("customInstance and the admin panel", () => {
  afterEach(() => {
    setAccessToken(null);
    setRefreshHandler(null);
    vi.restoreAllMocks();
  });

  function refuse() {
    const seen: InternalAxiosRequestConfig[] = [];
    axiosInstance.defaults.adapter = async (config) => {
      seen.push(config);
      throw new AxiosError("no", "ERR", config, null, { status: 401 } as AxiosResponse);
    };
    return seen;
  }

  it("neither sends the account's token to it nor refreshes the account over its 401", async () => {
    const seen = refuse();
    const refresh = vi.fn(async () => "new");
    setAccessToken("mine");
    setRefreshHandler(refresh);

    await expect(customInstance({ url: "/api/v1/admin/session" })).rejects.toThrow();
    expect(seen).toHaveLength(1);
    expect(seen[0].headers.Authorization).toBeUndefined();
    expect(refresh).not.toHaveBeenCalled();

    await expect(customInstance({ url: "/api/v1/sync" })).rejects.toThrow();
    expect(seen[1].headers.Authorization).toBe("Bearer mine");
    expect(refresh).toHaveBeenCalledOnce();
  });
});
