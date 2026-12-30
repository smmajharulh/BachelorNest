"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { useConfirm } from "@/components/common/ConfirmProvider";
import { Button } from "@/components/ui/form";

/**
 * Deletes an account for good (super admin only; the API checks too). Put it in a `flex flex-wrap` row:
 * an error takes its own line below the buttons.
 */
export function DeleteUserButton({
  userId,
  name,
  adCount,
  afterHref,
}: {
  userId: string;
  name: string;
  adCount: number;
  /** Where to go once deleted. */
  afterHref: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function remove() {
    const ads = adCount > 0 ? `, including ${adCount} ad${adCount === 1 ? "" : "s"}` : "";
    const yes = await confirm({
      title: `Delete ${name} permanently?`,
      text: (
        <>
          <p>Their account, messages and photos are erased{ads}. Payment records are kept. This can&apos;t be undone.</p>
          <p>To only block them, use Ban in the users list instead.</p>
        </>
      ),
      action: "Delete",
      danger: true,
      typeToConfirm: "DELETE",
    });
    if (!yes) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/super-admin/users/${userId}`, { method: "DELETE" });
      router.push(afterHref);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" variant="danger" loading={busy} onClick={remove}>
        Delete
      </Button>
      {error && <p role="alert" className="basis-full text-xs text-red-600">{error}</p>}
    </>
  );
}
