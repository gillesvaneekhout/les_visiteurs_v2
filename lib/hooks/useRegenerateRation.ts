/**
 * useRegenerateRation — POST /api/ration/regenerate as a TanStack
 * Query mutation, then prime the `["ration", "today"]` cache with
 * the fresh response so the home + session screens pick up the new
 * quote_ids without a network roundtrip.
 *
 * Wave 7d — wired from the "🎲 Nouvelle ration" button on home.
 *
 * Why mutation + setQueryData rather than invalidate
 * --------------------------------------------------
 * `invalidateQueries` would refetch the same data we just got back
 * from the POST. setQueryData uses the mutation's response directly,
 * so the user sees the new theme + quote count instantly.
 */

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { apiFetch } from "@/lib/api/client";
import type { GetRationTodayResponse } from "@/lib/api/types";

const RATION_KEY = ["ration", "today"] as const;

export function useRegenerateRation() {
  const qc = useQueryClient();

  return useMutation<GetRationTodayResponse, Error, void>({
    mutationFn: () =>
      apiFetch<GetRationTodayResponse>("/api/ration/regenerate", {
        method: "POST",
      }),
    onSuccess: (fresh) => {
      qc.setQueryData(RATION_KEY, fresh);
      toast.success("Nouvelle ration tirée. Bonne fortune, gentil.");
    },
    onError: (err) => {
      toast.error(`Le tirage a échoué : ${err.message}`);
    },
  });
}
