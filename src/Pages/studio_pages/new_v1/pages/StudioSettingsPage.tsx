import { useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Factory, FileText, Loader2, Percent, Plus, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SHUTTER_FINISHES, SHUTTER_FINISH_KINDS } from "../catalog/furnitureFinishCatalog";
import { STUDIO_COMPANY_DETAILS } from "../integration/companyDetails";
import { useSaveStudioSettings, useStudioSettings } from "../hooks/useStudioApi";
import type { StudioSettingsForSave } from "../types/studioApi.types";
import type { PaymentStage, PricingSettings, StudioSettings } from "../types/studio.types";
import { PROJECT_ADJUSTMENT_BOUNDS } from "../types/studioEnums";
import { notifyStudioError, notifyStudioSuccess } from "../utils/studioNotifications";
import { isPriceManagerRole } from "../utils/studioRoles";
import useGetRole from "../../../../Hooks/useGetRole";

const Card = ({ title, subtitle, icon: Icon, children }: { title: string; subtitle: string; icon: LucideIcon; children: ReactNode }) => (
  <section className="rounded-2xl border border-ash-light bg-white p-4 shadow-sm">
    <header className="mb-3 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-action-primary to-indigo-600 text-white"><Icon size={18} aria-hidden="true" /></span>
      <div>
        <h2 className="text-base font-bold text-text-strong">{title}</h2>
        <p className="text-xs text-text-muted">{subtitle}</p>
      </div>
    </header>
    <div className="space-y-3">{children}</div>
  </section>
);

const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label className="block min-w-0">
    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-soft">{label}</span>
    {children}
    {hint && <span className="mt-0.5 block text-[11px] text-text-muted">{hint}</span>}
  </label>
);

const inputClass = "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary disabled:bg-slate-50";

const toForm = (settings: StudioSettings): StudioSettingsForSave => ({
  company: settings.company,
  quotationDefaults: settings.quotationDefaults,
  pricingDefaults: settings.pricingDefaults,
  staffAdjustmentLimits: settings.staffAdjustmentLimits,
  production: settings.production,
});

const PERCENTAGES: { settingName: keyof PricingSettings; label: string }[] = [
  { settingName: "labourPercentage", label: "Labour %" },
  { settingName: "installationPercentage", label: "Installation %" },
  { settingName: "marginPercentage", label: "Margin %" },
  { settingName: "gstPercentage", label: "GST %" },
];

/** Route "studio/settings": letterhead, quotation defaults, default percentages, staff limits and factory choices. */
export const StudioSettingsPage = () => {
  const { organizationId = "" } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();
  const settingsQuery = useStudioSettings(organizationId);
  const saveSettings = useSaveStudioSettings(organizationId);
  const { role } = useGetRole();
  const canEdit = isPriceManagerRole(role);
  const [form, setForm] = useState<StudioSettingsForSave | null>(null);
  if (settingsQuery.data && form === null) setForm(toForm(settingsQuery.data));

  if (!form) {
    return <div className="flex min-h-[50vh] items-center justify-center">{settingsQuery.isError ? <p className="text-sm text-action-danger">{settingsQuery.error.message}</p> : <Loader2 className="animate-spin" aria-label="Loading" />}</div>;
  }
  const update = (changes: Partial<StudioSettingsForSave>) => setForm({ ...form, ...changes });
  const company = form.company;
  const quotation = form.quotationDefaults;
  const scheduleTotal = quotation.paymentSchedule.reduce((total, stage) => total + (Number.isFinite(stage.percentage) ? stage.percentage : 0), 0);
  const setStage = (index: number, changes: Partial<PaymentStage>) => update({ quotationDefaults: { ...quotation, paymentSchedule: quotation.paymentSchedule.map((stage, stageIndex) => (stageIndex === index ? { ...stage, ...changes } : stage)) } });

  const save = () =>
    saveSettings.mutate(form, {
      onSuccess: (saved) => {
        setForm(toForm(saved));
        notifyStudioSuccess("Settings saved", "New quotes will use these defaults.");
      },
      onError: (saveError) => notifyStudioError(saveError, "Could not save the settings"),
    });

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate("../main", { relative: "path" })} className="inline-flex items-center gap-1.5 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
          <ArrowLeft size={16} aria-hidden="true" /> Studio quotes
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-text-strong">Studio settings</h1>
          <p className="text-sm text-text-muted">{canEdit ? "Used by every quote of your firm." : "Only the owner or CTO can change these."}</p>
        </div>
        {canEdit && (
          // <button type="button" onClick={save} disabled={saveSettings.isPending} className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-action-primary-hover disabled:opacity-60">
          //   {saveSettings.isPending ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Save size={17} aria-hidden="true" />} Save settings
          // </button>

          <button type="button" onClick={save} disabled={saveSettings.isPending}
            //////////////////CHANGES STARTED //////////////////////////
            title={(saveSettings.isPending) ? "Please wait: saving" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-action-primary-hover disabled:opacity-60">
            {saveSettings.isPending ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Save size={17} aria-hidden="true" />} Save settings
          </button>
          
        )}
      </header>

      <fieldset disabled={!canEdit} className="space-y-4">
        <Card title="Firm details on the quotation" subtitle="Your CRM firm profile is used first once it is connected (integration/crmProfiles.ts); these fill any gaps." icon={Building2}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Firm name"><input className={inputClass} value={company.companyName} placeholder={STUDIO_COMPANY_DETAILS.companyName} onChange={(changeEvent) => update({ company: { ...company, companyName: changeEvent.target.value } })} /></Field>
            <Field label="Tagline"><input className={inputClass} value={company.tagline} onChange={(changeEvent) => update({ company: { ...company, tagline: changeEvent.target.value } })} /></Field>
            <Field label="Phone"><input className={inputClass} value={company.phone} onChange={(changeEvent) => update({ company: { ...company, phone: changeEvent.target.value } })} /></Field>
            <Field label="E-mail"><input className={inputClass} type="email" value={company.email} onChange={(changeEvent) => update({ company: { ...company, email: changeEvent.target.value } })} /></Field>
            <Field label="Website"><input className={inputClass} value={company.website} onChange={(changeEvent) => update({ company: { ...company, website: changeEvent.target.value } })} /></Field>
            <Field label="GSTIN"><input className={inputClass} value={company.gstin} maxLength={15} onChange={(changeEvent) => update({ company: { ...company, gstin: changeEvent.target.value.toUpperCase() } })} /></Field>
            <Field label="Address (one line per row)"><textarea className={inputClass} rows={3} value={company.addressLines.join("\n")} onChange={(changeEvent) => update({ company: { ...company, addressLines: changeEvent.target.value.split("\n") } })} /></Field>
            <Field label="Bank details (one line per row)"><textarea className={inputClass} rows={3} value={company.bankDetails.join("\n")} onChange={(changeEvent) => update({ company: { ...company, bankDetails: changeEvent.target.value.split("\n") } })} /></Field>
            <Field label="Logo URL" hint="An image on your S3 bucket (it must allow cross-origin GET to print)."><input className={inputClass} value={company.logoUrl} onChange={(changeEvent) => update({ company: { ...company, logoUrl: changeEvent.target.value } })} /></Field>
          </div>
        </Card>

        <Card title="Quotation defaults" subtitle="Every quote starts with these; a quote can be changed for its client on the Documents page." icon={FileText}>
          <Field label="Terms (one per line)"><textarea className={inputClass} rows={5} value={quotation.terms.join("\n")} onChange={(changeEvent) => update({ quotationDefaults: { ...quotation, terms: changeEvent.target.value.split("\n") } })} /></Field>
          <div>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-soft">Payment schedule</span>
            <ul className="space-y-1.5">
              {quotation.paymentSchedule.map((stage, index) => (
                <li key={index} className="flex items-center gap-2">
                  <input className={inputClass} value={stage.label} placeholder="Stage, e.g. On booking" onChange={(changeEvent) => setStage(index, { label: changeEvent.target.value })} aria-label={`Stage ${index + 1} name`} />
                  <input className={`${inputClass} w-20 shrink-0 text-right tabular-nums`} type="number" min={0} max={100} value={stage.percentage} onChange={(changeEvent) => setStage(index, { percentage: Number(changeEvent.target.value) })} aria-label={`Stage ${index + 1} percentage`} />
                  <span className="text-sm text-text-muted">%</span>
                  <button type="button" onClick={() => update({ quotationDefaults: { ...quotation, paymentSchedule: quotation.paymentSchedule.filter((_unused, stageIndex) => stageIndex !== index) } })} className="rounded-md p-1.5 text-action-danger hover:bg-red-50" aria-label={`Remove stage ${index + 1}`}><Trash2 size={15} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
            <div className="mt-1.5 flex items-center justify-between">
              <button type="button" onClick={() => update({ quotationDefaults: { ...quotation, paymentSchedule: [...quotation.paymentSchedule, { label: "", percentage: Math.max(0, 100 - scheduleTotal) }] } })} className="inline-flex items-center gap-1 text-sm font-semibold text-action-primary"><Plus size={15} aria-hidden="true" /> Add stage</button>
              {quotation.paymentSchedule.length > 0 && <span className={`text-xs font-semibold tabular-nums ${Math.abs(scheduleTotal - 100) < 0.01 ? "text-emerald-700" : "text-action-danger"}`}>Total {scheduleTotal}% {Math.abs(scheduleTotal - 100) < 0.01 ? "✓" : "(must be 100%)"}</span>}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <Field label="Valid for (days)"><input className={inputClass} type="number" min={1} max={365} value={quotation.validityDays} onChange={(changeEvent) => update({ quotationDefaults: { ...quotation, validityDays: Number(changeEvent.target.value) } })} /></Field>
            <Field label="Note printed under the total"><input className={inputClass} value={quotation.notes} onChange={(changeEvent) => update({ quotationDefaults: { ...quotation, notes: changeEvent.target.value } })} /></Field>
          </div>
        </Card>

        <Card title="Default percentages for new quotes" subtitle="Each quote keeps its own copy; the owner or CTO can change a quote's percentages in its Quote tab." icon={Percent}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PERCENTAGES.map(({ settingName, label }) => (
              <Field key={settingName} label={label}>
                <input className={`${inputClass} tabular-nums`} type="number" min={0} max={settingName === "gstPercentage" ? 100 : 500} step={0.5} value={form.pricingDefaults[settingName]} onChange={(changeEvent) => update({ pricingDefaults: { ...form.pricingDefaults, [settingName]: Number(changeEvent.target.value) } })} />
              </Field>
            ))}
          </div>
        </Card>

        <Card title="What staff may change" subtitle="Staff cannot change rates or percentages. They may raise or lower a whole project within this range; the owner and CTO can go beyond it." icon={SlidersHorizontal}>
          <div className="grid grid-cols-2 gap-3 sm:w-96">
            <Field label="Lowest (discount) %"><input className={`${inputClass} tabular-nums`} type="number" min={PROJECT_ADJUSTMENT_BOUNDS.minimumPercentage} max={0} step={0.5} value={form.staffAdjustmentLimits.minimumPercentage} onChange={(changeEvent) => update({ staffAdjustmentLimits: { ...form.staffAdjustmentLimits, minimumPercentage: Number(changeEvent.target.value) } })} /></Field>
            <Field label="Highest (markup) %"><input className={`${inputClass} tabular-nums`} type="number" min={0} max={PROJECT_ADJUSTMENT_BOUNDS.maximumPercentage} step={0.5} value={form.staffAdjustmentLimits.maximumPercentage} onChange={(changeEvent) => update({ staffAdjustmentLimits: { ...form.staffAdjustmentLimits, maximumPercentage: Number(changeEvent.target.value) } })} /></Field>
          </div>
        </Card>

        <Card title="Shutters: made in-house or by a vendor" subtitle="Ticked finishes are cut and pressed in your factory (they join the cut list and sheet count); the rest go on the vendor order." icon={Factory}>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {SHUTTER_FINISH_KINDS.map((finishKind) => {
              const isInHouse = form.production.inHouseShutterFinishes.includes(finishKind);
              return (
                <label key={finishKind} className="flex items-center gap-2 rounded-lg border border-ash-light px-2.5 py-1.5 text-sm">
                  <input type="checkbox" checked={isInHouse} onChange={() => update({ production: { inHouseShutterFinishes: isInHouse ? form.production.inHouseShutterFinishes.filter((finish) => finish !== finishKind) : [...form.production.inHouseShutterFinishes, finishKind] } })} />
                  <span className="flex-1">{SHUTTER_FINISHES[finishKind].displayName}</span>
                  <span className={`text-[11px] font-semibold ${isInHouse ? "text-emerald-700" : "text-sky-700"}`}>{isInHouse ? "In-house" : "Vendor"}</span>
                </label>
              );
            })}
          </div>
        </Card>
      </fieldset>
    </div>
  );
};
