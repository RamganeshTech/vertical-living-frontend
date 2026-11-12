/**
 * Fallback letterhead and terms for the quotation, used only where the CRM firm profile (integration/crmProfiles.ts)
 * and the Studio settings page leave a field empty. Fill these in once, or leave them and use Studio settings.
 */
import { useStudioSettings } from "../hooks/useStudioApi";
import type { CompanyDetails, PaymentStage } from "../types/studio.types";
import { useCrmFirmProfile } from "./crmProfiles";

export interface StudioCompanyDetails extends CompanyDetails {
  terms: string[];
  paymentSchedule: PaymentStage[];
  validityDays: number;
  notes: string;
}

export const STUDIO_COMPANY_DETAILS: StudioCompanyDetails = {
  companyName: "Vertical Living",
  tagline: "Interiors · Modular furniture · Construction",
  addressLines: ["Chennai, Tamil Nadu"],
  phone: "",
  email: "",
  website: "theverticalliving.com",
  gstin: "",
  logoUrl: "",
  bankDetails: [],
  // Placeholders; set your own in Studio settings.
  terms: [
    "Prices include GST as shown. Civil, plumbing and electrical work not listed here are excluded.",
    "Colours and textures on screen are indicative; the final finish follows the physical sample approved by the client.",
    "Installation starts once the site is ready (walls finished, flooring done, power available).",
  ],
  paymentSchedule: [
    { label: "On order confirmation", percentage: 50 },
    { label: "Before dispatch from the factory", percentage: 40 },
    { label: "On handover", percentage: 10 },
  ],
  validityDays: 15,
  notes: "",
};

const firstFilled = (...candidates: (string | undefined)[]): string => candidates.find((candidate) => candidate && candidate.trim()) ?? "";
const firstList = <Item,>(...candidates: (Item[] | undefined)[]): Item[] => candidates.find((candidate) => candidate && candidate.length > 0) ?? [];

/** The letterhead and default terms: CRM firm profile → Studio settings → the fallback above, field by field. */
export const useStudioCompanyDetails = (organizationId: string): StudioCompanyDetails => {
  const firm = useCrmFirmProfile(organizationId);
  const settings = useStudioSettings(organizationId).data;
  const company = settings?.company;
  const defaults = settings?.quotationDefaults;
  return {
    companyName: firstFilled(firm?.companyName, company?.companyName, STUDIO_COMPANY_DETAILS.companyName),
    tagline: firstFilled(firm?.tagline, company?.tagline, STUDIO_COMPANY_DETAILS.tagline),
    addressLines: firstList(firm?.addressLines, company?.addressLines, STUDIO_COMPANY_DETAILS.addressLines),
    phone: firstFilled(firm?.phone, company?.phone, STUDIO_COMPANY_DETAILS.phone),
    email: firstFilled(firm?.email, company?.email, STUDIO_COMPANY_DETAILS.email),
    website: firstFilled(firm?.website, company?.website, STUDIO_COMPANY_DETAILS.website),
    gstin: firstFilled(firm?.gstin, company?.gstin, STUDIO_COMPANY_DETAILS.gstin),
    logoUrl: firstFilled(firm?.logoUrl, company?.logoUrl, STUDIO_COMPANY_DETAILS.logoUrl),
    bankDetails: firstList(firm?.bankDetails, company?.bankDetails, STUDIO_COMPANY_DETAILS.bankDetails),
    terms: firstList(defaults?.terms, STUDIO_COMPANY_DETAILS.terms),
    paymentSchedule: firstList(defaults?.paymentSchedule, STUDIO_COMPANY_DETAILS.paymentSchedule),
    validityDays: defaults?.validityDays ?? STUDIO_COMPANY_DETAILS.validityDays,
    notes: firstFilled(defaults?.notes, STUDIO_COMPANY_DETAILS.notes),
  };
};
