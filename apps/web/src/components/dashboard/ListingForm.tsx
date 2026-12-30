"use client";

import { trackEvent } from "@/lib/analytics";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Star, X } from "lucide-react";
import {
  GENDER_PREFS,
  GENDER_PREF_LABELS,
  LIMITS,
  LISTING_TYPES,
  LISTING_TYPE_LABELS,
  TENANT_PREFS,
  TENANT_PREF_LABELS,
  type AmenityDTO,
  type AreaDTO,
  type GenderPref,
  type LandmarkDTO,
  type ListingDetailDTO,
  type ListingImageDTO,
  type ListingType,
  type TenantPref,
} from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { compressImage } from "@/lib/compress-image";
import { cn } from "@/lib/utils";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm } from "@/components/common/ConfirmProvider";
import { Button, Field, inputClass } from "@/components/ui/form";
import { imageUrl } from "@/lib/image-url";

type Props = {
  areas: AreaDTO[];
  amenities: AmenityDTO[];
  landmarks: LandmarkDTO[];
  initial?: ListingDetailDTO;
  /** Admins can post live ads for a landlord's phone number (launch seeding). */
  isAdmin?: boolean;
};

type FormState = {
  type: ListingType;
  title: string;
  description: string;
  rent: string;
  deposit: string;
  serviceCharge: string;
  utilitiesIncluded: boolean;
  areaId: string;
  addressLine: string;
  genderPref: GenderPref;
  tenantPref: TenantPref;
  totalSeats: string;
  availableSeats: string;
  bedrooms: string;
  bathrooms: string;
  floor: string;
  availableFrom: string;
  mealSystem: boolean;
  amenityIds: number[];
  landmarkIds: number[];
};

const str = (n: number | null | undefined) => (n == null ? "" : String(n));
const firstOfNextMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1, 12).toISOString().slice(0, 10);
};

function initialState(l?: ListingDetailDTO): FormState {
  return {
    type: l?.type ?? "SEAT",
    title: l?.title ?? "",
    description: l?.description ?? "",
    rent: l?.rent ? String(l.rent) : "", // 0 = a draft without a rent yet
    deposit: str(l?.deposit),
    serviceCharge: str(l?.serviceCharge),
    utilitiesIncluded: l?.utilitiesIncluded ?? false,
    areaId: str(l?.areaId),
    addressLine: l?.addressLine ?? "",
    genderPref: l?.genderPref ?? "ANY",
    tenantPref: l?.tenantPref ?? "ANY",
    totalSeats: str(l?.totalSeats),
    availableSeats: str(l?.availableSeats),
    bedrooms: str(l?.bedrooms),
    bathrooms: str(l?.bathrooms),
    floor: str(l?.floor),
    availableFrom: l ? l.availableFrom.slice(0, 10) : firstOfNextMonth(),
    mealSystem: l?.mealSystem ?? false,
    amenityIds: l?.amenities.map((a) => a.id) ?? [],
    landmarkIds: l?.landmarks.map((x) => x.id) ?? [],
  };
}

export function ListingForm({ areas, amenities, landmarks, initial, isAdmin = false }: Props) {
  const router = useRouter();
  const confirm = useConfirm();
  /** The saved draft being worked on. Set after the first save too, so a retry never makes a second copy. */
  const [draftId, setDraftId] = useState(initial?.status === "DRAFT" ? initial.id : undefined);
  const isEdit = !!initial && !draftId;
  const listingId = initial?.id ?? draftId;
  const [postFor, setPostFor] = useState(false);
  const [owner, setOwner] = useState({ phone: "", name: "" });
  const [posted, setPosted] = useState<{ slug: string; owner: string }>();
  const [f, setF] = useState<FormState>(() => initialState(initial));
  const [existing, setExisting] = useState<ListingImageDTO[]>(initial?.images ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState<"draft" | "submit">();

  const previews = useMemo(() => newFiles.map((file) => URL.createObjectURL(file)), [newFiles]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setF((s) => ({ ...s, [key]: value }));
  const toggle = (key: "amenityIds" | "landmarkIds", id: number) =>
    setF((s) => ({ ...s, [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id] }));

  const photoCount = existing.length + newFiles.length;
  const err = (k: keyof FormState) => errors[k];

  async function addFiles(list: FileList | null) {
    if (!list) return;
    const room = LIMITS.MAX_IMAGES_PER_LISTING - photoCount;
    const picked = Array.from(list).slice(0, Math.max(0, room));
    const compressed = await Promise.all(picked.map((file) => compressImage(file)));
    setNewFiles((prev) => [...prev, ...compressed]);
  }

  async function removeExisting(img: ListingImageDTO) {
    if (!listingId || !(await confirm({ title: "Remove this photo?", action: "Remove", danger: true }))) return;
    await api(`/listings/${listingId}/images/${img.id}`, { method: "DELETE" });
    setExisting((prev) => prev.filter((x) => x.id !== img.id));
  }

  async function makeCover(img: ListingImageDTO) {
    if (!listingId) return;
    const order = [img, ...existing.filter((x) => x.id !== img.id)];
    setExisting(order);
    await api(`/listings/${listingId}/images/order`, { method: "PUT", json: { ids: order.map((x) => x.id) } });
  }

  async function uploadPhotos(id: string) {
    if (!newFiles.length) return;
    const fd = new FormData();
    newFiles.forEach((file) => fd.append("images", file));
    const res = await api<ListingImageDTO[]>(`/listings/${id}/images`, { method: "POST", body: fd });
    setExisting(res.data);
    setNewFiles([]);
  }

  async function save(as: "draft" | "submit") {
    setErrors({});
    setFormError(undefined);
    setPosted(undefined);
    setSaving(as);

    const num = (v: string) => (v.trim() === "" ? undefined : Number(v));
    const isSeat = f.type === "SEAT";
    const payload = {
      type: f.type,
      title: f.title,
      description: f.description,
      rent: num(f.rent),
      deposit: num(f.deposit),
      serviceCharge: num(f.serviceCharge),
      utilitiesIncluded: f.utilitiesIncluded,
      areaId: num(f.areaId),
      addressLine: f.addressLine,
      genderPref: f.genderPref,
      tenantPref: f.tenantPref,
      totalSeats: isSeat ? num(f.totalSeats) : undefined,
      availableSeats: isSeat ? num(f.availableSeats) : undefined,
      bedrooms: isSeat ? undefined : num(f.bedrooms),
      bathrooms: num(f.bathrooms),
      floor: num(f.floor),
      availableFrom: f.availableFrom,
      mealSystem: f.mealSystem,
      amenityIds: f.amenityIds,
      landmarkIds: f.landmarkIds,
      onBehalf:
        isAdmin && postFor && !isEdit ? { ownerPhone: owner.phone.trim(), ownerName: owner.name.trim() } : undefined,
    };

    try {
      if (as === "draft") {
        const saved = draftId
          ? await api<{ id: string }>(`/listings/${draftId}/draft`, { method: "PUT", json: payload })
          : await api<{ id: string }>("/listings/drafts", { method: "POST", json: payload });
        setDraftId(saved.data.id);
        await uploadPhotos(saved.data.id);
        router.push("/dashboard/listings?draft=1");
        router.refresh();
        return;
      }
      // Photos first: once submitted, the ad is no longer a draft that can be retried.
      if (draftId) await uploadPhotos(draftId);

      const res = draftId
        ? await api<{ id: string; slug: string; status?: string }>(`/listings/${draftId}/submit`, { method: "POST", json: payload })
        : isEdit
        ? await api<{ id: string; slug: string; status?: string }>(`/listings/${initial!.id}`, { method: "PATCH", json: payload })
        : await api<{ id: string; slug: string; status?: string }>("/listings", { method: "POST", json: payload });

      if (!draftId) await uploadPhotos(res.data.id);
      if (!isEdit) trackEvent("listing_submitted", { listing_type: payload.type });

      // Admin posting for landlords: stay on the form, ready for the next ad.
      if (payload.onBehalf) {
        setPosted({ slug: res.data.slug, owner: payload.onBehalf.ownerName });
        setF(initialState());
        setExisting([]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // With fees on, a new ad goes to the payment page first.
      const next = isEdit
        ? "/dashboard/listings?updated=1"
        : res.data.status === "AWAITING_PAYMENT"
          ? `/dashboard/listings/${res.data.id}/pay`
          : "/dashboard/listings?created=1";
      router.push(next);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiClientError) {
        const fe = Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, v[0] ?? ""]));
        setErrors(fe);
        setFormError(Object.keys(fe).length ? "Please fix the highlighted fields." : e.message);
      } else {
        setFormError("Network error — check your connection and try again.");
      }
    } finally {
      setSaving(undefined);
    }
  }

  const section = "space-y-4 rounded-2xl border border-border bg-background p-5 shadow-card";
  const chip = (on: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-sm transition",
      on ? "border-brand bg-brand-50 font-medium text-brand-800 dark:bg-brand-900/40 dark:text-brand-100" : "border-border hover:border-brand",
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save("submit");
      }}
      className="space-y-6" noValidate>
      {formError && <AlertPopup onClose={() => setFormError(undefined)}>{formError}</AlertPopup>}
      {posted && (
        <AlertPopup kind="success" onClose={() => setPosted(undefined)}>
          Live now for {posted.owner}.{" "}
          <a href={`/listings/${posted.slug}`} target="_blank" rel="noreferrer" className="font-semibold underline">
            View ad
          </a>{" "}
          — the form is cleared for the next one (landlord details kept).
        </AlertPopup>
      )}

      {isAdmin && !isEdit && !draftId && (
        <section className="space-y-4 rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-700 dark:bg-amber-950/30">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-brand" checked={postFor} onChange={(e) => setPostFor(e.target.checked)} />
            <span>
              <span className="font-semibold">Admin: post for a landlord</span>
              <span className="block text-sm text-muted">
                The ad goes live immediately and is owned by the landlord&apos;s phone number, so tenants call them directly.
                They can log in later with that number to edit it. Only do this with the landlord&apos;s permission.
              </span>
            </span>
          </label>
          {postFor && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Landlord's mobile number" htmlFor="ownerPhone" error={errors.onBehalf}>
                <input
                  id="ownerPhone"
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  className={inputClass}
                  value={owner.phone}
                  onChange={(e) => setOwner((o) => ({ ...o, phone: e.target.value }))}
                />
              </Field>
              <Field label="Landlord's name" htmlFor="ownerName">
                <input
                  id="ownerName"
                  className={inputClass}
                  value={owner.name}
                  maxLength={100}
                  onChange={(e) => setOwner((o) => ({ ...o, name: e.target.value }))}
                />
              </Field>
            </div>
          )}
          {!postFor && <p className="text-sm text-muted">As an admin, your own ads also skip review.</p>}
        </section>
      )}

      {/* 1. What */}
      <section className={section}>
        <h2 className="font-semibold">1. What are you letting?</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LISTING_TYPES.map((t) => (
            <button key={t} type="button" onClick={() => set("type", t)} className={cn(chip(f.type === t), "rounded-lg py-3")}>
              {LISTING_TYPE_LABELS[t].en}
              <span className="block font-bangla text-xs text-muted">{LISTING_TYPE_LABELS[t].bn}</span>
            </button>
          ))}
        </div>
        <Field label="Ad title" htmlFor="title" error={err("title")} hint="e.g. “2 seats available in Block C near NSU, students only”">
          <input id="title" className={inputClass} value={f.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="description" error={err("description")} hint="Room size, house rules, who lives there, nearby transport…">
          <textarea id="description" rows={6} className={inputClass} value={f.description} maxLength={5000} onChange={(e) => set("description", e.target.value)} />
        </Field>
      </section>

      {/* 2. Where */}
      <section className={section}>
        <h2 className="font-semibold">2. Where is it?</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Area" htmlFor="areaId" error={err("areaId")}>
            <select id="areaId" className={inputClass} value={f.areaId} onChange={(e) => set("areaId", e.target.value)}>
              <option value="">Choose area…</option>
              {areas.map((a) => (
                <optgroup key={a.id} label={a.name}>
                  <option value={a.id}>{a.name} (general)</option>
                  {a.children?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="Address" htmlFor="addressLine" error={err("addressLine")} hint="Only shown to logged-in users">
            <input id="addressLine" className={inputClass} placeholder="House 12, Road 5, Block C" value={f.addressLine} onChange={(e) => set("addressLine", e.target.value)} />
          </Field>
        </div>
        <div>
          <p className="text-sm font-medium">Near (optional)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {landmarks.map((l) => (
              <button key={l.id} type="button" title={l.name} onClick={() => toggle("landmarkIds", l.id)} className={chip(f.landmarkIds.includes(l.id))}>
                {l.shortName}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Rent */}
      <section className={section}>
        <h2 className="font-semibold">3. Rent & costs</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Rent per month (৳)${f.type === "SEAT" ? " per seat" : ""}`} htmlFor="rent" error={err("rent")}>
            <input id="rent" type="number" inputMode="numeric" min={0} step={100} className={inputClass} value={f.rent} onChange={(e) => set("rent", e.target.value)} />
          </Field>
          <Field label="Advance / deposit (৳)" htmlFor="deposit" error={err("deposit")}>
            <input id="deposit" type="number" inputMode="numeric" min={0} step={100} className={inputClass} value={f.deposit} onChange={(e) => set("deposit", e.target.value)} />
          </Field>
          <Field label="Service charge (৳)" htmlFor="serviceCharge" error={err("serviceCharge")}>
            <input id="serviceCharge" type="number" inputMode="numeric" min={0} step={100} className={inputClass} value={f.serviceCharge} onChange={(e) => set("serviceCharge", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-brand-600" checked={f.utilitiesIncluded} onChange={(e) => set("utilitiesIncluded", e.target.checked)} />
          Gas, electricity & water bills are included in rent
        </label>
      </section>

      {/* 4. Details */}
      <section className={section}>
        <h2 className="font-semibold">4. Details</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Who can rent" htmlFor="genderPref">
            <select id="genderPref" className={inputClass} value={f.genderPref} onChange={(e) => set("genderPref", e.target.value as GenderPref)}>
              {GENDER_PREFS.map((g) => <option key={g} value={g}>{GENDER_PREF_LABELS[g].en}</option>)}
            </select>
          </Field>
          <Field label="Preferred tenants" htmlFor="tenantPref">
            <select id="tenantPref" className={inputClass} value={f.tenantPref} onChange={(e) => set("tenantPref", e.target.value as TenantPref)}>
              {TENANT_PREFS.map((t) => <option key={t} value={t}>{TENANT_PREF_LABELS[t].en}</option>)}
            </select>
          </Field>
          <Field label="Available from" htmlFor="availableFrom" error={err("availableFrom")}>
            <input id="availableFrom" type="date" className={inputClass} value={f.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} />
          </Field>

          {f.type === "SEAT" ? (
            <>
              <Field label="Seats in the room" htmlFor="totalSeats" error={err("totalSeats")}>
                <input id="totalSeats" type="number" min={1} max={20} className={inputClass} value={f.totalSeats} onChange={(e) => set("totalSeats", e.target.value)} />
              </Field>
              <Field label="Seats available" htmlFor="availableSeats" error={err("availableSeats")}>
                <input id="availableSeats" type="number" min={0} max={20} className={inputClass} value={f.availableSeats} onChange={(e) => set("availableSeats", e.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Bedrooms" htmlFor="bedrooms" error={err("bedrooms")}>
              <input id="bedrooms" type="number" min={0} max={10} className={inputClass} value={f.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} />
            </Field>
          )}
          <Field label="Bathrooms" htmlFor="bathrooms" error={err("bathrooms")}>
            <input id="bathrooms" type="number" min={0} max={10} className={inputClass} value={f.bathrooms} onChange={(e) => set("bathrooms", e.target.value)} />
          </Field>
          <Field label="Floor (0 = ground)" htmlFor="floor" error={err("floor")}>
            <input id="floor" type="number" min={0} max={50} className={inputClass} value={f.floor} onChange={(e) => set("floor", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-brand-600" checked={f.mealSystem} onChange={(e) => set("mealSystem", e.target.checked)} />
          Meal system available (khala / mess cooking)
        </label>
        <div>
          <p className="text-sm font-medium">Amenities</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {amenities.map((a) => (
              <button key={a.id} type="button" onClick={() => toggle("amenityIds", a.id)} className={chip(f.amenityIds.includes(a.id))}>
                {a.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Photos */}
      <section className={section}>
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">5. Photos</h2>
          <span className="text-sm text-muted">{photoCount}/{LIMITS.MAX_IMAGES_PER_LISTING}</span>
        </div>
        <p className="text-sm text-muted">Ads with clear photos of the room, bathroom and building get far more calls. The first photo is the cover.</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {existing.map((img, i) => (
            <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl(img.url, 240)} alt="" className="size-full object-cover" />
              {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] font-semibold text-white">Cover</span>}
              <div className="absolute top-1 right-1 flex gap-1">
                {i > 0 && (
                  <button type="button" onClick={() => makeCover(img)} aria-label="Make cover photo" className="rounded-full bg-black/60 p-1 text-white">
                    <Star className="size-3.5" aria-hidden />
                  </button>
                )}
                <button type="button" onClick={() => removeExisting(img)} aria-label="Remove photo" className="rounded-full bg-black/60 p-1 text-white">
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
            </div>
          ))}
          {previews.map((src, i) => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-lg bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
              {existing.length === 0 && i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] font-semibold text-white">Cover</span>}
              <button type="button" onClick={() => setNewFiles((p) => p.filter((_, j) => j !== i))} aria-label="Remove photo" className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white">
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}
          {photoCount < LIMITS.MAX_IMAGES_PER_LISTING && (
            <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border text-muted hover:border-brand hover:text-brand-700">
              <span className="text-center text-xs">
                <ImagePlus className="mx-auto mb-1 size-6" aria-hidden />
                Add photos
              </span>
              <input type="file" accept="image/*,.heic,.heif" multiple className="sr-only" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
        {/* An ad posted for a landlord belongs to them, so it can't wait in the admin's drafts. */}
        {!isEdit && !(isAdmin && postFor) && (
          <Button type="button" variant="secondary" loading={saving === "draft"} disabled={!!saving} onClick={() => void save("draft")}>
            Save as draft
          </Button>
        )}
        <Button type="submit" loading={saving === "submit"} disabled={!!saving}>
          {isEdit ? "Save changes" : "Submit ad for review"}
        </Button>
      </div>
    </form>
  );
}
