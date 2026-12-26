import { describe, expect, it } from "vitest";
import {
  displayPathForCode,
  isCompletePartyCode,
  normalizeTvPartyCodeInput,
} from "./display-code";

describe("normalizeTvPartyCodeInput", () => {
  it("strips non-alphanumeric characters and uppercases", () => {
    expect(normalizeTvPartyCodeInput(" ab-12x ")).toBe("AB12X");
  });

  it("caps length at six characters", () => {
    expect(normalizeTvPartyCodeInput("ABCDEFGH")).toBe("ABCDEF");
  });
});

describe("isCompletePartyCode", () => {
  it("requires exactly six characters after normalization", () => {
    expect(isCompletePartyCode("ABC12")).toBe(false);
    expect(isCompletePartyCode("ABC12D")).toBe(true);
  });
});

describe("displayPathForCode", () => {
  it("builds the display URL segment", () => {
    expect(displayPathForCode("abc12d")).toBe("/display/ABC12D");
  });
});