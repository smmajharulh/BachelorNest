"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GENDERS, GENDER_LABELS, LANDMARKS, OCCUPATIONS, OCCUPATION_LABELS, isStaff, type Gender, type MeDTO, type Occupation } from "@bachelornest/shared";
import { AvatarUpload, IdCardUpload } from "./ProfileImages";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Button, Field, inputClass } from "@/components/ui/form";

/**
 * The profile form. With `adminUserId` an admin edits someone else's profile: it saves to the admin API,
 * the mobile number becomes editable, and photos can be viewed/removed but not uploaded.
 */
export function ProfileForm({
  user,
  adminUserId,
  actions,
}: {
  user: MeDTO;
  adminUserId?: string;
  /** More buttons beside "Save changes". */
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  const isAdmin = !!adminUserId;
  const endpoint = isAdmin ? `/admin/users/${adminUserId}/profile` : "/users/me";
  const you = isAdmin ? "they" : "you";
  const [phone, setPhone] = useState(user.phone);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  // Only admins change the account type here; users switch their own with LL/TN in the navbar.
  const [adminRole, setAdminRole] = useState<"TENANT" | "LANDLORD">(user.role === "TENANT" ? "TENANT" : "LANDLORD");
  const canEditRole = isAdmin && !isStaff(user.role);
  const role = canEditRole ? adminRole : user.role;
  const [occupation, setOccupation] = useState<Occupation | "">(user.occupation ?? "");
  const [gender, setGender] = useState<Gender | "">(user.gender ?? "");
  const [university, setUniversity] = useState(user.university ?? "");
  const [address, setAddress] = useState(user.address ?? "");
  const [ecName, setEcName] = useState(user.emergencyContactName ?? "");
  const [ecPhone, setEcPhone] = useState(user.emergencyContactPhone ?? "");
  const [ecRelation, setEcRelation] = useState(user.emergencyContactRelation ?? "");
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string }>();
  const [saving, setSaving] = useState(false);

  // Only tenants need these.
  const showTenantDetails = role === "TENANT";
  const universities = LANDMARKS.filter((l) => l.type === "UNIVERSITY").map((l) => l.name);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(undefined);
    try {
      await api(endpoint, {
        method: "PATCH",
        json: {
          ...(isAdmin ? { phone } : {}),
          name,
          email,
          bio,
          ...(canEditRole ? { role: adminRole } : {}),
          gender,
          occupation,
          university,
          address,
          emergencyContactName: ecName,
          emergencyContactPhone: ecPhone,
          emergencyContactRelation: ecRelation,
        },
      });
      setMsg({ kind: "success", text: isAdmin ? "Changes saved." : "Profile saved." });
      router.refresh();
    } catch (err) {
      const text =
        err instanceof ApiClientError ? (Object.values(err.fieldErrors)[0]?.[0] ?? err.message) : "Network error";
      setMsg({ kind: "error", text });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-card">
      <AvatarUpload user={user} adminUserId={adminUserId} />
      {msg && <AlertPopup kind={msg.kind} onClose={() => setMsg(undefined)}>{msg.text}</AlertPopup>}
      {isAdmin ? (
        <Field label="Mobile number" htmlFor="phone" hint="Shown to tenants on this person's ads. Must be unique.">
          <input id="phone" type="tel" inputMode="tel" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </Field>
      ) : (
        <Field label="Mobile number" htmlFor="phone" hint={<>Used for login. <Link href="/contact?type=phone" className="font-medium text-brand-700 underline underline-offset-2 dark:text-brand-200">Ask us to change it</Link></>}>
          <input id="phone" className={inputClass} value={user.phone} disabled />
        </Field>
      )}
      <Field label="Name" htmlFor="name">
        <input id="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      </Field>
      <Field label="Email (optional)" htmlFor="email">
        <input id="email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={isAdmin ? "About (optional)" : "About you (optional)"} htmlFor="bio" hint={`Shown to people who view ${isAdmin ? "their" : "your"} ads.`}>
        <textarea id="bio" rows={3} maxLength={500} className={inputClass} value={bio} onChange={(e) => setBio(e.target.value)} />
      </Field>
      {canEditRole && (
        <Field label="Account type" htmlFor="role">
          <select id="role" className={inputClass} value={adminRole} onChange={(e) => setAdminRole(e.target.value as "TENANT" | "LANDLORD")}>
            <option value="TENANT">Tenant — finds a place</option>
            <option value="LANDLORD">Landlord — posts to-let ads</option>
          </select>
        </Field>
      )}
      {showTenantDetails && (
        <fieldset className="space-y-4 border-t border-border pt-5">
          <legend className="sr-only">Tenant details</legend>
          <div>
            <h2 className="text-base font-bold">Tenant details</h2>
            <p className="text-sm text-muted">
              {isAdmin
                ? "Private to the tenant and staff — never shown on ads or to landlords."
                : "Optional. Only you can see these — they are never shown on your ads or to landlords."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender" htmlFor="gender">
              <select id="gender" className={inputClass} value={gender} onChange={(e) => setGender(e.target.value as Gender | "")}>
                <option value="">Select…</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>{GENDER_LABELS[g].en}</option>
                ))}
              </select>
            </Field>
            <Field label={isAdmin ? "Occupation" : "I am a…"} htmlFor="occupation" hint={`Required. Decides which ID card ${you} add.`}>
              <select
                id="occupation"
                className={inputClass}
                value={occupation}
                onChange={async (e) => {
                  const next = e.target.value as Occupation | "";
                  setOccupation(next);
                  // Save straight away so the ID card upload below knows which card it is.
                  if (next) await api(endpoint, { method: "PATCH", json: { occupation: next } }).then(() => router.refresh()).catch(() => {});
                }}
              >
                <option value="">Select…</option>
                {OCCUPATIONS.map((o) => (
                  <option key={o} value={o}>{OCCUPATION_LABELS[o].en}</option>
                ))}
              </select>
            </Field>
            <Field label={occupation === "JOB_HOLDER" ? "Workplace" : "University / workplace"} htmlFor="university">
              <input id="university" list="university-options" maxLength={150} className={inputClass} value={university} onChange={(e) => setUniversity(e.target.value)} placeholder="e.g. North South University" autoComplete="organization" />
              <datalist id="university-options">
                {universities.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <IdCardUpload user={user} occupation={occupation} adminUserId={adminUserId} />
          </div>
          <Field label="Permanent address" htmlFor="address" hint={`${isAdmin ? "Their" : "Your"} home address (village/area, district).`}>
            <textarea id="address" rows={2} maxLength={300} className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
          </Field>
          <div className="space-y-3 rounded-xl bg-surface p-4">
            <p className="text-sm font-semibold">Emergency contact</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="ecName">
                <input id="ecName" maxLength={100} className={inputClass} value={ecName} onChange={(e) => setEcName(e.target.value)} />
              </Field>
              <Field label="Relation" htmlFor="ecRelation">
                <input id="ecRelation" list="relation-options" maxLength={50} className={inputClass} value={ecRelation} onChange={(e) => setEcRelation(e.target.value)} placeholder="e.g. Father" />
                <datalist id="relation-options">
                  {["Father", "Mother", "Brother", "Sister", "Guardian", "Spouse", "Friend"].map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </Field>
            </div>
            <Field label="Mobile number" htmlFor="ecPhone">
              <input id="ecPhone" type="tel" inputMode="tel" maxLength={15} className={inputClass} value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} placeholder="01XXXXXXXXX" />
            </Field>
          </div>
        </fieldset>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving}>
          {isAdmin ? "Save changes" : "Save profile"}
        </Button>
        {actions}
      </div>
    </form>
  );
}
