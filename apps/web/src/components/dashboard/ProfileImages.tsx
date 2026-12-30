"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, IdCard, Trash2, Upload } from "lucide-react";
import { OCCUPATION_LABELS, type MeDTO, type Occupation } from "@bachelornest/shared";
import { api, ApiClientError, PUBLIC_API_URL } from "@/lib/api";
import { compressImage } from "@/lib/compress-image";
import { imageUrl } from "@/lib/image-url";
import { formatDate } from "@/lib/utils";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm } from "@/components/common/ConfirmProvider";

const ACCEPT = "image/*,.heic,.heif";

async function upload(path: string, file: File) {
  const fd = new FormData();
  fd.append("image", await compressImage(file));
  await api(path, { method: "POST", body: fd });
}

const errorText = (err: unknown) => (err instanceof ApiClientError ? err.message : "Upload failed. Please try again.");

/** Optional profile photo. */
export function AvatarUpload({ user, adminUserId }: { user: MeDTO; adminUserId?: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(undefined);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- resized by imageUrl()
          <img src={imageUrl(user.avatarUrl, 160)} alt="Your profile photo" className="size-20 rounded-full object-cover ring-2 ring-border" referrerPolicy="no-referrer" />
        ) : (
          <span className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-2xl font-bold text-brand-800">
            {user.name.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">Profile photo <span className="font-normal text-muted">(optional)</span></p>
          <div className="flex flex-wrap gap-2">
            {!adminUserId && (
            <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-surface ${busy ? "pointer-events-none opacity-60" : ""}`}>
              <Camera className="size-4" aria-hidden /> {busy ? "Uploading…" : user.avatarUrl ? "Change" : "Upload"}
              <input
                type="file"
                accept={ACCEPT}
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void run(() => upload("/users/me/avatar", f));
                }}
              />
            </label>
            )}
            {!user.avatarUrl && adminUserId && <span className="text-sm text-muted">No photo</span>}
            {user.avatarUrl && (
              <button type="button" disabled={busy} onClick={async () => {
                  if (adminUserId && !(await confirm({ title: "Remove this person's profile photo?", action: "Remove", danger: true }))) return;
                  void run(() => api(adminUserId ? `/admin/users/${adminUserId}/avatar` : "/users/me/avatar", { method: "DELETE" }));
                }} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground">
                <Trash2 className="size-4" aria-hidden /> Remove
              </button>
            )}
          </div>
        </div>
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}

/**
 * Required for tenants: university ID card (students) or job ID card (job holders).
 * Stored privately — only the tenant and BachelorNest staff can open it.
 */
export function IdCardUpload({ user, occupation, adminUserId }: { user: MeDTO; occupation: Occupation | ""; adminUserId?: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [version, setVersion] = useState(user.idCardUploadedAt ?? "");
  const label = occupation ? OCCUPATION_LABELS[occupation].idCard.en : "ID card";
  const hasCard = !!user.idCardUploadedAt;
  const cardUrl = `${PUBLIC_API_URL}${adminUserId ? `/admin/users/${adminUserId}` : "/users/me"}/id-card?v=${encodeURIComponent(version)}`;

  async function removeCard() {
    const yes = await confirm({
      title: "Remove this ID card?",
      text: "The tenant will have to upload a new one before contacting owners.",
      action: "Remove",
      danger: true,
    });
    if (!yes) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/users/${adminUserId}/id-card`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (adminUserId) {
    return (
      <div className="space-y-3 rounded-xl border border-border p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <IdCard className="size-4" aria-hidden /> {label}
        </p>
        {hasCard ? (
          <>
            <a href={cardUrl} target="_blank" rel="noopener noreferrer" className="block w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element -- private image served by the API to staff */}
              <img src={cardUrl} alt={label} className="max-h-56 rounded-lg border border-border object-contain" />
            </a>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted">Uploaded {formatDate(user.idCardUploadedAt!)}</span>
              <button type="button" disabled={busy} onClick={() => void removeCard()} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-surface">
                <Trash2 className="size-3.5" aria-hidden /> Remove (fake or unreadable)
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Not uploaded yet — they can&apos;t contact owners until they add it.</p>
        )}
        {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
      </div>
    );
  }

  async function onFile(f: File) {
    setBusy(true);
    setError(undefined);
    try {
      await upload("/users/me/id-card", f);
      setVersion(String(Date.now()));
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <IdCard className="size-4" aria-hidden /> {label} <span className="text-red-600">*</span>
        </p>
        <p className="text-xs text-muted">
          A clear photo of the front side. Required before you can contact owners. Only you and the BachelorNest team can see it.
        </p>
      </div>
      {hasCard && (
        <a href={cardUrl} target="_blank" rel="noopener noreferrer" className="block w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element -- private image served by the API with the login cookie */}
          <img src={cardUrl} alt={`Your ${label}`} className="max-h-40 rounded-lg border border-border object-contain" />
        </a>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-surface ${busy || !occupation ? "pointer-events-none opacity-60" : ""}`}>
          <Upload className="size-4" aria-hidden /> {busy ? "Uploading…" : hasCard ? "Replace photo" : "Upload photo"}
          <input
            type="file"
            accept={ACCEPT}
            className="sr-only"
            disabled={busy || !occupation}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void onFile(f);
            }}
          />
        </label>
        {hasCard ? (
          <span className="text-xs text-muted">Uploaded {formatDate(user.idCardUploadedAt!)}</span>
        ) : !occupation ? (
          <span className="text-xs text-muted">Choose student or job holder first.</span>
        ) : null}
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
