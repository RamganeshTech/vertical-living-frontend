/**
 * CONNECT YOUR CRM PROFILES HERE. The CRM already keeps the firm's profile and each client's profile; the Studio
 * prints them on the quotation. Return them from your existing hooks; return null while loading or when missing.
 * What is printed, in order: the CRM profile → Studio settings → integration/companyDetails.ts.
 * For the client: details typed for this quote (Documents page) → the CRM client of the studio's project → the quote name.
 */
import type { ClientDetails, CompanyDetails } from "../types/studio.types";

/** Replace with your organisation / firm profile hook. */
export const useCrmFirmProfile = (organizationId: string): Partial<CompanyDetails> | null => {
  void organizationId;
  return null;
};

/** Replace with your hook that gives the client of a project. */
export const useCrmClientProfile = (organizationId: string, projectId: string | null): Partial<ClientDetails> | null => {
  void organizationId;
  void projectId;
  return null;
};
