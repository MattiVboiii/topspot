import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  CHROMIUM69_GLOBAL_THIS_POLYFILL,
  CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID,
} from "./chromium69-global-this-polyfill";

describe("chromium69 globalThis polyfill", () => {
  it("defines globalThis on self when missing", () => {
    const selfRef: { globalThis?: unknown } = {};
    const sandbox = {
      globalThis: undefined,
      self: selfRef,
      window: selfRef,
      Object,
      Function,
    };
    vm.createContext(sandbox);
    vm.runInContext(CHROMIUM69_GLOBAL_THIS_POLYFILL, sandbox);
    expect(selfRef.globalThis).toBe(selfRef);
  });

  it("is a no-op when globalThis already exists", () => {
    const sentinel = { kind: "existing" };
    const sandbox = {
      globalThis: sentinel,
      self: {},
      Object,
      Function,
    };
    vm.createContext(sandbox);
    vm.runInContext(CHROMIUM69_GLOBAL_THIS_POLYFILL, sandbox);
    expect(sandbox.globalThis).toBe(sentinel);
  });

  it("uses a stable script element id", () => {
    expect(CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID).toMatch(
      /^chromium69-global-this-polyfill$/,
    );
  });
});