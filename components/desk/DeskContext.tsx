"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  type DistributionRecord,
  type Family,
  type Item,
} from "../../lib/ration-desk";
import type { Role } from "../../lib/auth/roles";

export type DeskUser = { name: string; email: string; role: Role };

export type DeskNotice = {
  text: string;
  kind: "success" | "error";
} | null;

type PostResult = {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
};

type DeskContextValue = {
  user: DeskUser;
  families: Family[];
  stock: Record<Item, number>;
  distributions: DistributionRecord[];
  loading: boolean;
  busy: boolean;
  notice: DeskNotice;
  setNotice: (notice: DeskNotice) => void;
  post: (payload: Record<string, unknown>) => Promise<PostResult>;
  reload: () => void;
};

const EMPTY_STOCK: Record<Item, number> = {
  flour: 0,
  rice: 0,
  sugar: 0,
  oil: 0,
  daal: 0,
};

const STORAGE_KEY = "ration-desk-families";

const DeskContext = createContext<DeskContextValue | null>(null);

function readSavedDesk(): Record<string, unknown> | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return undefined;
  }
  try {
    return JSON.parse(saved) as Record<string, unknown>;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return undefined;
  }
}

export function DeskProvider({
  user,
  children,
}: {
  user: DeskUser;
  children: ReactNode;
}) {
  const [families, setFamilies] = useState<Family[]>([]);
  const [stock, setStock] = useState<Record<Item, number>>({ ...EMPTY_STOCK });
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<DeskNotice>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDesk() {
      try {
        const response = await fetch("/api/ration-desk", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!active) {
          return;
        }
        if (!result.ok) {
          setNotice({ text: result.error, kind: "error" });
          return;
        }

        const data = result.data as {
          families?: Family[];
          stock?: Record<Item, number>;
          distributions?: DistributionRecord[];
        };
        const databaseIsEmpty =
          (!data.families || data.families.length === 0) &&
          (!data.distributions || data.distributions.length === 0);

        const saved = readSavedDesk();
        if (saved && databaseIsEmpty) {
          try {
            const migrationResponse = await fetch("/api/ration-desk", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "import", data: saved }),
            });
            const migrationResult = await migrationResponse.json();
            if (migrationResult.ok) {
              window.localStorage.removeItem(STORAGE_KEY);
              const migrated = migrationResult.data as {
                families?: Family[];
                stock?: Record<Item, number>;
                distributions?: DistributionRecord[];
              };
              setFamilies(migrated.families ?? []);
              setStock(migrated.stock ?? { ...EMPTY_STOCK });
              setDistributions(migrated.distributions ?? []);
              return;
            }
          } catch {
            // Migration is best effort; fall through to the database copy.
          }
        }

        setFamilies(data.families ?? []);
        setStock(data.stock ?? { ...EMPTY_STOCK });
        setDistributions(data.distributions ?? []);
      } catch (error) {
        if (active) {
          setNotice({
            text:
              error instanceof Error
                ? error.message
                : "Could not connect to the database.",
            kind: "error",
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDesk();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const applyData = useCallback((data: unknown) => {
    const state = data as {
      families?: Family[];
      stock?: Record<Item, number>;
      distributions?: DistributionRecord[];
    };
    setFamilies(state.families ?? []);
    setStock(state.stock ?? { ...EMPTY_STOCK });
    if (state.distributions) {
      setDistributions(state.distributions);
    }
  }, []);

  const post = useCallback(
    async (payload: Record<string, unknown>): Promise<PostResult> => {
      setBusy(true);
      try {
        const response = await fetch("/api/ration-desk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = (await response.json()) as PostResult;
        if (result.ok && result.data !== undefined) {
          applyData(result.data);
        }
        return result;
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Could not reach the server.",
        };
      } finally {
        setBusy(false);
      }
    },
    [applyData],
  );

  const reload = useCallback(() => {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }, []);

  const value = useMemo(
    () => ({
      user,
      families,
      stock,
      distributions,
      loading,
      busy,
      notice,
      setNotice,
      post,
      reload,
    }),
    [
      user,
      families,
      stock,
      distributions,
      loading,
      busy,
      notice,
      post,
      reload,
    ],
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk(): DeskContextValue {
  const context = useContext(DeskContext);
  if (!context) {
    throw new Error("useDesk must be used inside DeskProvider.");
  }
  return context;
}
