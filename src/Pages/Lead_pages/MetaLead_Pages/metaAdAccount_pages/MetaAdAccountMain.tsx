import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import {
  // useGetAllMetaAdAccounts,
  useUpsertMetaAdAccount,
  // useDeleteMetaAdAccount,
  type MetaAdAccountPayload,
  type MetaAdAccountResponse,
  useGetMetaAdAccountsByOrgId,
  useDeleteMetaAdAccountByOrgId,
} from "../../../../apiList/marketing_api/lead_api/metaAdAccountApi"; // TODO: adjust to the real path of your hooks file
import { useParams } from "react-router-dom";

// Keep in sync with MAX_META_AD_ACCOUNTS_PER_ORG on the server.
const MAX_ACCOUNTS = 2;

// TODO: set this to the real public path of your webhook route.
// The account's _id is appended to it, e.g. <base>/<accountId>
const WEBHOOK_BASE_URL = `${import.meta.env.VITE_API_URL ?? ""}/v1/lead/meta/webhook/account`;

const INPUT_CLASS =
  "w-full px-3 py-2 border border-brand-ash rounded-lg focus:ring-1 focus:ring-text-main focus:border-text-main outline-none bg-brand-surface-hover text-text-main placeholder-text-soft transition-colors";

const getErrorMessage = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.message || fallback;

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "—";

// ============================================================
// Small presentational pieces
// ============================================================

const TokenBadge = ({ label, isSet }: { label: string; isSet: boolean }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${isSet
      ? "bg-action-primary/10 text-action-primary border-action-primary/30"
      : "bg-action-danger/10 text-action-danger border-action-danger/30"
      }`}
  >
    <i className={`fas ${isSet ? "fa-check-circle" : "fa-exclamation-circle"}`}></i>
    {label}
  </span>
);

const DetailRow = ({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) => (
  <div className="flex items-start justify-between gap-4 py-2.5">
    <span className="text-xs font-medium text-text-muted shrink-0">{label}</span>
    <span className={`text-sm text-text-main text-right break-all ${mono ? "font-mono" : ""}`}>
      {value || <span className="text-text-soft">Not set</span>}
    </span>
  </div>
);

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div>
    <label className="block text-sm font-medium text-text-main mb-2">{label}</label>
    {children}
    {hint && <p className="text-xs text-text-soft mt-1.5">{hint}</p>}
  </div>
);

// ============================================================
// Account card
// ============================================================

const AccountCard = ({
  account,
  copiedKey,
  onCopy,
  onEdit,
  onDelete,
}: {
  account: MetaAdAccountResponse;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  const webhookUrl = `${WEBHOOK_BASE_URL}/${account._id}`;
  const copyKey = `webhook-${account._id}`;

  return (
    <div className="bg-brand-surface rounded-xl border border-brand-ash shadow-sm flex flex-col">
      {/* Card header */}
      <div className="p-5 border-b border-brand-ash flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#1877F2]/10 border border-[#1877F2]/20 flex items-center justify-center flex-shrink-0">
            <i className="fab fa-facebook text-[#1877F2]"></i>
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-text-strong truncate">
              {account.accountName || "Untitled account"}
            </h3>
            <p className="text-xs text-text-muted">Updated {formatDate(account.updatedAt)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={onEdit}
            className="px-3 py-1.5 bg-brand-surface border border-brand-ash rounded-lg text-xs font-semibold text-text-main hover:bg-brand-ash hover:text-text-strong transition-colors cursor-pointer shadow-sm"
          >
            <i className="fas fa-pen mr-1.5 text-[10px]"></i> Edit
          </button>
          <button
            onClick={onDelete}
            className="px-3 py-1.5 bg-brand-surface border border-action-danger/30 rounded-lg text-xs font-semibold text-action-danger hover:bg-action-danger/10 transition-colors cursor-pointer shadow-sm"
          >
            <i className="fas fa-trash mr-1.5 text-[10px]"></i> Delete
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="px-5 py-2 divide-y divide-brand-ash">
        <DetailRow label="Ad account ID" value={account.metaAdAccountId} mono />
        <DetailRow label="Facebook page ID" value={account.facebookPageId} mono />
        <DetailRow label="Dataset ID" value={account.metaDatasetId} mono />
      </div>

      {/* Token status */}
      <div className="px-5 pb-4 pt-2 flex flex-wrap gap-2">
        <TokenBadge label="Access token" isSet={account.hasAccessToken} />
        <TokenBadge label="Verify token" isSet={account.hasVerifyToken} />
        <TokenBadge label="Dataset token" isSet={account.hasDatasetToken} />
      </div>

      {/* Webhook URL */}
      <div className="mx-5 mb-5 rounded-lg border border-brand-ash bg-brand-surface-hover p-3">
        <p className="text-xs font-medium text-text-muted mb-1.5">Webhook callback URL</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-xs text-text-main break-all">{webhookUrl}</code>
          <button
            onClick={() => onCopy(copyKey, webhookUrl)}
            className="px-2.5 py-1.5 bg-brand-surface border border-brand-ash rounded-md text-xs font-semibold text-text-main hover:bg-brand-ash transition-colors cursor-pointer flex-shrink-0"
          >
            <i className={`fas ${copiedKey === copyKey ? "fa-check" : "fa-copy"} mr-1.5`}></i>
            {copiedKey === copyKey ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// Add / edit modal
// ============================================================

interface FormState {
  accountName: string;
  metaAdAccountId: string;
  facebookPageId: string;
  metaDatasetId: string;
  metaAccessToken: string;
  metaVerifyToken: string;
  metaDatasetToken: string;
}

const toForm = (a: MetaAdAccountResponse | null): FormState => ({
  accountName: a?.accountName ?? "",
  metaAdAccountId: a?.metaAdAccountId ?? "",
  facebookPageId: a?.facebookPageId ?? "",
  metaDatasetId: a?.metaDatasetId ?? "",
  // Tokens are never sent back by the server, so they always start empty.
  metaAccessToken: "",
  metaVerifyToken: "",
  metaDatasetToken: "",
});

const AccountFormModal = ({
  account,
  isSaving,
  serverError,
  onClose,
  onSubmit,
}: {
  account: MetaAdAccountResponse | null;
  isSaving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: MetaAdAccountPayload) => void;
}) => {
  const isEdit = !!account;
  const [form, setForm] = useState<FormState>(() => toForm(account));
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const setField = (key: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const tokenPlaceholder = isEdit ? "Leave blank to keep the current token" : "Paste token";

  const handleSubmit = () => {
    const name = form.accountName.trim();
    const adId = form.metaAdAccountId.trim();

    if (!name) return setLocalError("Account name is required");
    if (adId && !/^(act_)?\d+$/.test(adId)) {
      return setLocalError("Ad account ID must be digits, optionally prefixed with act_");
    }
    setLocalError(null);

    const payload: MetaAdAccountPayload = {
      accountName: name,
      metaAdAccountId: adId ? (adId.startsWith("act_") ? adId : `act_${adId}`) : null,
      facebookPageId: form.facebookPageId.trim() || null,
      metaDatasetId: form.metaDatasetId.trim() || null,
    };
    // Only send secrets that were actually typed; blank keeps the stored value.
    if (form.metaAccessToken.trim()) payload.metaAccessToken = form.metaAccessToken.trim();
    if (form.metaVerifyToken.trim()) payload.metaVerifyToken = form.metaVerifyToken.trim();
    if (form.metaDatasetToken.trim()) payload.metaDatasetToken = form.metaDatasetToken.trim();

    onSubmit(payload);
  };

  const generateVerifyToken = () =>
    setForm((f) => ({ ...f, metaVerifyToken: crypto.randomUUID().replace(/-/g, "") }));

  const errorMessage = localError || serverError;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="bg-brand-surface w-full max-w-2xl rounded-2xl border-2 border-brand-ash shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b-2 border-brand-ash flex items-center justify-between bg-brand-surface-hover shrink-0">
          <h2 className="text-xl font-bold text-text-strong flex items-center">
            <i className="fab fa-facebook mr-3 text-[#1877F2]"></i>
            {isEdit ? "Edit Meta Ad Account" : "Add Meta Ad Account"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-brand-ash text-text-muted hover:text-text-strong transition-colors cursor-pointer"
          >
            <i className="fas fa-times text-lg"></i>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <Field label="Account name">
            <input
              type="text"
              placeholder="e.g. Vertical Living - Main"
              value={form.accountName}
              onChange={setField("accountName")}
              className={INPUT_CLASS}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Ad account ID" hint="Digits are enough, act_ is added automatically">
              <input
                type="text"
                placeholder="act_1234567890"
                value={form.metaAdAccountId}
                onChange={setField("metaAdAccountId")}
                className={`${INPUT_CLASS} font-mono`}
              />
            </Field>
            <Field label="Facebook page ID">
              <input
                type="text"
                value={form.facebookPageId}
                onChange={setField("facebookPageId")}
                className={`${INPUT_CLASS} font-mono`}
              />
            </Field>
          </div>

          <Field label="Dataset ID">
            <input
              type="text"
              value={form.metaDatasetId}
              onChange={setField("metaDatasetId")}
              className={`${INPUT_CLASS} font-mono`}
            />
          </Field>

          <div className="pt-4 border-t border-brand-ash space-y-5">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Secrets</p>

            <Field label="Access token" hint={isEdit && account?.hasAccessToken ? "A token is saved already" : undefined}>
              <input
                type="password"
                autoComplete="new-password"
                placeholder={tokenPlaceholder}
                value={form.metaAccessToken}
                onChange={setField("metaAccessToken")}
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Verify token" hint={isEdit && account?.hasVerifyToken ? "A token is saved already" : "Use the same value in the Meta webhook setup"}>
              <div className="flex gap-2">
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder={tokenPlaceholder}
                  value={form.metaVerifyToken}
                  onChange={setField("metaVerifyToken")}
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={generateVerifyToken}
                  className="px-3 py-2 bg-brand-surface border border-brand-ash rounded-lg text-xs font-semibold text-text-main hover:bg-brand-ash transition-colors cursor-pointer whitespace-nowrap"
                >
                  Generate
                </button>
              </div>
            </Field>

            <Field label="Dataset token" hint={isEdit && account?.hasDatasetToken ? "A token is saved already" : undefined}>
              <input
                type="password"
                autoComplete="new-password"
                placeholder={tokenPlaceholder}
                value={form.metaDatasetToken}
                onChange={setField("metaDatasetToken")}
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          {errorMessage && (
            <div className="p-3 bg-action-danger/10 border border-action-danger/30 rounded-lg text-sm text-action-danger">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t-2 border-brand-ash flex items-center justify-end gap-3 bg-brand-surface-hover shrink-0">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 bg-brand-surface border border-brand-ash rounded-lg text-sm font-semibold text-text-main hover:bg-brand-ash transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-5 py-2 bg-action-primary text-brand-surface rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving && <i className="fas fa-spinner fa-spin mr-2"></i>}
            {isEdit ? "Save changes" : "Add account"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// Delete confirmation
// ============================================================

const DeleteConfirmModal = ({
  account,
  isDeleting,
  serverError,
  onCancel,
  onConfirm,
}: {
  account: MetaAdAccountResponse;
  isDeleting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
    <div className="bg-brand-surface w-full max-w-md rounded-2xl border-2 border-brand-ash shadow-2xl overflow-hidden">
      <div className="p-6">
        <h2 className="text-lg font-bold text-text-strong mb-2">Delete this account?</h2>
        <p className="text-sm text-text-muted">
          <span className="font-semibold text-text-main">{account.accountName || "Untitled account"}</span> and its saved
          tokens will be removed. Lead webhooks that use it will stop working.
        </p>
        {serverError && (
          <div className="mt-4 p-3 bg-action-danger/10 border border-action-danger/30 rounded-lg text-sm text-action-danger">
            {serverError}
          </div>
        )}
      </div>
      <div className="p-4 border-t-2 border-brand-ash flex justify-end gap-3 bg-brand-surface-hover">
        <button
          onClick={onCancel}
          disabled={isDeleting}
          className="px-4 py-2 bg-brand-surface border border-brand-ash rounded-lg text-sm font-semibold text-text-main hover:bg-brand-ash transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={isDeleting}
          className="px-4 py-2 bg-action-danger text-brand-surface rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isDeleting && <i className="fas fa-spinner fa-spin mr-2"></i>}
          Delete
        </button>
      </div>
    </div>
  </div>
);

// ============================================================
// Main page
// ============================================================

const MetaAdAccountMain = () => {
  const { organizationId } = useParams()
  // const { data, isLoading, isError, error, refetch } = useGetAllMetaAdAccounts();

  const {
    data,
    isLoading,
    error,
    isError,
    refetch
  } = useGetMetaAdAccountsByOrgId(organizationId);
  const upsertMutation = useUpsertMetaAdAccount();
  const deleteMutation = useDeleteMetaAdAccountByOrgId(
    organizationId!
  );

  const accounts = data ?? [];
  const limitReached = accounts.length >= MAX_ACCOUNTS;

  const [modal, setModal] = useState<{ open: boolean; account: MetaAdAccountResponse | null }>({
    open: false,
    account: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<MetaAdAccountResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const openModal = (account: MetaAdAccountResponse | null) => {
    upsertMutation.reset();
    setModal({ open: true, account });
  };
  const closeModal = () => setModal({ open: false, account: null });

  const handleSave = async (payload: MetaAdAccountPayload) => {
    try {
      // await upsertMutation.mutateAsync({ payload, id: modal.account?._id });
      await upsertMutation.mutateAsync({
        payload: {
          ...payload,
          organizationId,
        },
        id: modal.account?._id,
      });
      closeModal();
    } catch {
      // the error is shown in the modal via upsertMutation.error
    }
  };

  const openDelete = (account: MetaAdAccountResponse) => {
    deleteMutation.reset();
    setDeleteTarget(account);
  };

  // const handleDelete = async () => {
  //   if (!deleteTarget) return;
  //   try {
  //     await deleteMutation.mutateAsync({ id: deleteTarget._id });
  //     setDeleteTarget(null);
  //   } catch {
  //     // the error is shown in the modal via deleteMutation.error
  //   }
  // };

  const handleDelete = async () => {
    if (!deleteTarget || !organizationId) return;

    try {
      await deleteMutation.mutateAsync({
        id: deleteTarget._id,
      });

      setDeleteTarget(null);
    } catch {
      // the error is shown in the modal via deleteMutation.error
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1500);
    } catch {
      // clipboard not available, ignore
    }
  };

  return (
    <div className="space-y-0 h-full max-h-full overflow-y-auto bg-[#fdfdfd] text-text-main p-2">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6 pb-4 border-b border-ash-medium">
        <div>
          <h1 className="text-2xl font-semibold text-text-strong flex items-center">
            <i className="fab fa-facebook mr-3 font-bold text-[#1877F2]"></i>
            Meta Ad Accounts
          </h1>
          <p className="text-sm text-text-muted mt-1">
            {accounts.length} of {MAX_ACCOUNTS} accounts added
          </p>
        </div>

        <button
          onClick={() => openModal(null)}
          disabled={limitReached || isLoading}
          title={limitReached ? `You can add up to ${MAX_ACCOUNTS} accounts` : undefined}
          className="px-4 py-2 bg-action-primary text-brand-surface rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <i className="fas fa-plus mr-2"></i> Add account
        </button>
      </header>

      {/* States */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <i className="fa-solid fa-circle-notch fa-spin text-4xl text-text-muted"></i>
        </div>
      ) : isError ? (
        <div className="max-w-xl mx-auto mt-10 p-6 bg-action-danger/10 border border-action-danger/30 rounded-xl text-center">
          <div className="text-action-danger font-semibold mb-2 text-xl">⚠️ Error Occurred</div>
          <p className="text-text-muted mb-4">{getErrorMessage(error, "Failed to load Meta ad accounts")}</p>
          <button
            onClick={() => refetch()}
            className="bg-action-danger text-brand-surface px-6 py-2 rounded-lg font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-center justify-center bg-[#fefefe] rounded-xl border-2 border-ash-medium p-12 shadow-sm">
          <i className="fab fa-facebook text-5xl text-brand-ash-dark mb-4" />
          <h3 className="text-xl font-semibold text-text-strong mb-2">No Meta ad accounts yet</h3>
          <p className="text-text-muted text-center max-w-md mb-5">
            Add an ad account to start receiving leads from your Meta lead forms.
          </p>
          <button
            onClick={() => openModal(null)}
            className="px-4 py-2 bg-action-primary text-brand-surface rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <i className="fas fa-plus mr-2"></i> Add account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {accounts.map((account) => (
            <AccountCard
              key={account._id}
              account={account}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              onEdit={() => openModal(account)}
              onDelete={() => openDelete(account)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {modal.open && (
        <AccountFormModal
          account={modal.account}
          isSaving={upsertMutation.isPending}
          serverError={upsertMutation.isError ? getErrorMessage(upsertMutation.error, "Failed to save account") : null}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          account={deleteTarget}
          isDeleting={deleteMutation.isPending}
          serverError={deleteMutation.isError ? getErrorMessage(deleteMutation.error, "Failed to delete account") : null}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};

export default MetaAdAccountMain;