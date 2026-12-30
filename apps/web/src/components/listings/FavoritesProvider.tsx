"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "@/lib/api";

type Favorites = { loggedIn: boolean; isSaved: (listingId: string) => boolean; toggle: (listingId: string) => Promise<void> };

const FavoritesContext = createContext<Favorites>({ loggedIn: false, isSaved: () => false, toggle: async () => {} });

/** The visitor's saved places, shared by every heart on the site so they always agree. `savedIds` is null when signed out. */
export function FavoritesProvider({ savedIds, children }: { savedIds: string[] | null; children: React.ReactNode }) {
  const [ids, setIds] = useState(() => new Set(savedIds));

  // Fresh ids arrive from the server after login, logout or a refresh.
  const serverKey = savedIds?.join() ?? null;
  const [seenKey, setSeenKey] = useState(serverKey);
  if (seenKey !== serverKey) {
    setSeenKey(serverKey);
    setIds(new Set(savedIds));
  }

  const toggle = useCallback(
    async (id: string) => {
      const save = !ids.has(id);
      const set = (saved: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (saved) next.add(id);
          else next.delete(id);
          return next;
        });
      set(save); // optimistic
      try {
        await api(`/favorites/${id}`, { method: save ? "POST" : "DELETE" });
      } catch {
        set(!save);
      }
    },
    [ids],
  );

  const loggedIn = savedIds !== null;
  const value = useMemo(() => ({ loggedIn, isSaved: (id: string) => ids.has(id), toggle }), [loggedIn, ids, toggle]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
