import { useState } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import type { StudioCompanyDetails } from "../../integration/companyDetails";
import { useUpdateStudio } from "../../hooks/useStudioApi";
import type { StudioDocument } from "../../types/studioApi.types";
import type { ClientDetails, PaymentStage, QuotationDetails } from "../../types/studio.types";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";

const inputClass = "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary";

const CLIENT_FIELDS: { field: keyof ClientDetails; label: string }[] = [
  { field: "name", label: "Client name" },
  { field: "phone", label: "Phone" },
  { field: "email", label: "E-mail" },
  { field: "gstin", label: "GSTIN (business clients)" },
];

/**
 * This client's quotation: their details (when the CRM client profile is empty or different), and, if needed,
 * their own payment schedule, terms, validity and note instead of the firm's defaults. Saved on the studio.
 */
export const QuotationDetailsEditor = ({ organizationId, studio, company, crmClient, onClose }: { organizationId: string; studio: StudioDocument; company: StudioCompanyDetails; crmClient: Partial<ClientDetails> | null; onClose: () => void }) => {
  const saved = studio.quotationDetails;
  const [details, setDetails] = useState<QuotationDetails>(() => ({
    client: { name: saved?.client.name ?? "", phone: saved?.client.phone ?? "", email: saved?.client.email ?? "", address: saved?.client.address ?? "", gstin: saved?.client.gstin ?? "" },
    usesOrganisationDefaults: saved?.usesOrganisationDefaults !== false,
    // Starting a custom version copies the firm's defaults, so only the differences need typing.
    terms: saved && !saved.usesOrganisationDefaults ? saved.terms : company.terms,
    paymentSchedule: saved && !saved.usesOrganisationDefaults ? saved.paymentSchedule : company.paymentSchedule,
    validityDays: saved && !saved.usesOrganisationDefaults ? saved.validityDays : company.validityDays,
    notes: saved && !saved.usesOrganisationDefaults ? saved.notes : company.notes,
  }));
  const updateStudio = useUpdateStudio(organizationId, studio._id);
  const scheduleTotal = details.paymentSchedule.reduce((total, stage) => total + (Number.isFinite(stage.percentage) ? stage.percentage : 0), 0);
  const isScheduleValid = details.usesOrganisationDefaults || details.paymentSchedule.length === 0 || Math.abs(scheduleTotal - 100) < 0.01;
  const setStage = (index: number, changes: Partial<PaymentStage>) => setDetails({ ...details, paymentSchedule: details.paymentSchedule.map((stage, stageIndex) => (stageIndex === index ? { ...stage, ...changes } : stage)) });

  const save = () =>
    updateStudio.mutate(
      { version: studio.version, quotationDetails: { ...details, terms: details.terms.map((term) => term.trim()).filter(Boolean), paymentSchedule: details.paymentSchedule.filter((stage) => stage.label.trim()) } },
      {
        onSuccess: () => {
          notifyStudioSuccess("Quotation updated", "Saved for this client.");
          onClose();
        },
        onError: (saveError) => notifyStudioError(saveError, "Could not save the quotation details"),
      }
    );

  return (
    <section className="mx-auto mb-3 max-w-[210mm] rounded-2xl border border-orange-200 bg-orange-50/60 p-4 print:hidden" aria-label="Quotation details for this client">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-text-strong">For this client</h2>
        <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-white" aria-label="Close"><X size={18} aria-hidden="true" /></button>
      </header>
      <div className="grid gap-2 sm:grid-cols-2">
        {CLIENT_FIELDS.map(({ field, label }) => (
          <label key={field} className="block">
            <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">{label}</span>
            <input className={inputClass} value={details.client[field]} placeholder={crmClient?.[field] ?? (field === "name" ? studio.quoteName : "")} onChange={(changeEvent) => setDetails({ ...details, client: { ...details.client, [field]: changeEvent.target.value } })} />
          </label>
        ))}
        <label className="block sm:col-span-2">
          <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Address</span>
          <textarea className={inputClass} rows={2} value={details.client.address} placeholder={crmClient?.address ?? ""} onChange={(changeEvent) => setDetails({ ...details, client: { ...details.client, address: changeEvent.target.value } })} />
        </label>
      </div>
      <p className="mt-1 text-[11px] text-text-muted">Leave a box empty to use the CRM client profile.</p>

      <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={details.usesOrganisationDefaults} onChange={(changeEvent) => setDetails({ ...details, usesOrganisationDefaults: changeEvent.target.checked })} />
        Use the firm's payment schedule, terms and validity (Studio settings)
      </label>
      {!details.usesOrganisationDefaults && (
        <div className="mt-3 space-y-3">
          <div>
            <span className="mb-1 block text-[11px] font-semibold text-text-muted">Payment schedule</span>
            <ul className="space-y-1.5">
              {details.paymentSchedule.map((stage, index) => (
                <li key={index} className="flex items-center gap-2">
                  <input className={inputClass} value={stage.label} onChange={(changeEvent) => setStage(index, { label: changeEvent.target.value })} aria-label={`Stage ${index + 1} name`} />
                  <input className={`${inputClass} w-20 shrink-0 text-right tabular-nums`} type="number" min={0} max={100} value={stage.percentage} onChange={(changeEvent) => setStage(index, { percentage: Number(changeEvent.target.value) })} aria-label={`Stage ${index + 1} percentage`} />
                  <span className="text-sm">%</span>
                  <button type="button" onClick={() => setDetails({ ...details, paymentSchedule: details.paymentSchedule.filter((_unused, stageIndex) => stageIndex !== index) })} className="rounded-md p-1.5 text-action-danger hover:bg-red-50" aria-label={`Remove stage ${index + 1}`}><Trash2 size={15} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
            <div className="mt-1 flex items-center justify-between">
              <button type="button" onClick={() => setDetails({ ...details, paymentSchedule: [...details.paymentSchedule, { label: "", percentage: Math.max(0, 100 - scheduleTotal) }] })} className="inline-flex items-center gap-1 text-sm font-semibold text-action-primary"><Plus size={15} aria-hidden="true" /> Add stage</button>
              <span className={`text-xs font-semibold ${isScheduleValid ? "text-emerald-700" : "text-action-danger"}`}>Total {scheduleTotal}%{isScheduleValid ? " ✓" : " (must be 100%)"}</span>
            </div>
          </div>
          <label className="block">
            <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Terms (one per line)</span>
            <textarea className={inputClass} rows={4} value={details.terms.join("\n")} onChange={(changeEvent) => setDetails({ ...details, terms: changeEvent.target.value.split("\n") })} />
          </label>
          <div className="grid gap-2 sm:grid-cols-[9rem_1fr]">
            <label className="block">
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Valid for (days)</span>
              <input className={inputClass} type="number" min={1} max={365} value={details.validityDays} onChange={(changeEvent) => setDetails({ ...details, validityDays: Number(changeEvent.target.value) })} />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Note under the total</span>
              <input className={inputClass} value={details.notes} onChange={(changeEvent) => setDetails({ ...details, notes: changeEvent.target.value })} />
            </label>
          </div>
        </div>
      )}
      <div className="mt-3 flex justify-end">
        {/* <button type="button" disabled={!isScheduleValid || updateStudio.isPending} onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          {updateStudio.isPending ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />} Save for this client
        </button> */}

        <button type="button" disabled={!isScheduleValid || updateStudio.isPending}
          //////////////////CHANGES STARTED //////////////////////////
          title={(!isScheduleValid || updateStudio.isPending) ? !isScheduleValid ? "The payment stages must add up to 100%" : "Please wait: saving" : undefined}
          /////////////////////////CHGNES ENDED/////////////////////////
          onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          {updateStudio.isPending ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />} Save for this client
        </button>
      </div>
    </section>
  );
};
