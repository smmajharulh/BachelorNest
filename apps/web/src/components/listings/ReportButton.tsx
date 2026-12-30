"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";
import { REPORT_REASONS, REPORT_REASON_LABELS, type ReportReason } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Button, inputClass } from "@/components/ui/form";

export function ReportButton({ listingId, loggedIn, loginHref }: { listingId: string; loggedIn: boolean; loginHref: string }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("FAKE");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string }>();
  const [showThanks, setShowThanks] = useState(true);

  if (result?.kind === "success")
    return (
      <>
        <p className="text-sm text-muted">{result.text}</p>
        {showThanks && <AlertPopup kind="success" onClose={() => setShowThanks(false)}>{result.text}</AlertPopup>}
      </>
    );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => (loggedIn ? setOpen(true) : router.push(loginHref))}
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-red-600"
      >
        <Flag className="size-4" aria-hidden /> {t.report.open}
      </button>
    );
  }

  return (
    <form
      className="space-y-3 rounded-2xl border border-border bg-surface/50 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api(`/listings/${listingId}/report`, { method: "POST", json: { reason, details: details || undefined } });
          setResult({ kind: "success", text: t.report.thanks });
        } catch (err) {
          setResult({ kind: "error", text: err instanceof ApiClientError ? err.message : t.common.networkError });
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset className="space-y-1.5">
        <legend className="mb-1 text-sm font-semibold">{t.report.title}</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r} className="flex items-center gap-2 text-sm">
            <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-brand-600" />
            {REPORT_REASON_LABELS[r][locale]}
          </label>
        ))}
      </fieldset>
      <textarea
        rows={2}
        maxLength={1000}
        className={inputClass}
        placeholder={t.report.details}
        aria-label={t.report.details}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
      />
      {result?.kind === "error" && <AlertPopup onClose={() => setResult(undefined)}>{result.text}</AlertPopup>}
      <div className="flex gap-2">
        <Button type="submit" variant="danger" loading={busy}>
          {t.report.submit}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
          {t.inquiry.cancel}
        </Button>
      </div>
    </form>
  );
}
