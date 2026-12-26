import { normalizePartyCode } from "@/lib/party/codes";

export const PARTY_CODE_LENGTH = 6;

export function normalizeTvPartyCodeInput(raw: string): string {
  return normalizePartyCode(raw).slice(0, PARTY_CODE_LENGTH);
}

export function isCompletePartyCode(code: string): boolean {
  return normalizeTvPartyCodeInput(code).length === PARTY_CODE_LENGTH;
}

export function displayPathForCode(code: string): string {
  return `/display/${normalizeTvPartyCodeInput(code)}`;
}