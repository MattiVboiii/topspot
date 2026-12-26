import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readTvAudioPreference,
  writeTvAudioPreference,
} from "./audio-preference";

function mockSessionStorage() {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => {
      data.clear();
    },
  };
  vi.stubGlobal("window", { sessionStorage: storage });
  return storage;
}

describe("tv audio session preference", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists display-only for the browser session", () => {
    mockSessionStorage();
    writeTvAudioPreference("party-abc", "display-only");
    expect(readTvAudioPreference("party-abc")).toBe("display-only");
    expect(readTvAudioPreference("other")).toBeNull();
  });
});