"use client";

import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { btnDanger, btnPrimary } from "@/components/ui";

export type AdminFormResult = {
  ok?: boolean;
  error?: string;
  warning?: string;
  count?: number;
};

const WarningContext = createContext<((warning: string) => void) | null>(null);

export function AdminFeedback({ children }: { children: ReactNode }) {
  const [warning, setWarning] = useState("");
  return (
    <WarningContext.Provider value={setWarning}>
      {warning && <div role="alert" aria-live="polite" className="mb-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p className="font-semibold">Perhatian: jadwal booking</p><p className="mt-1">{warning}</p><p className="mt-2">Booking tidak dihapus otomatis. Periksa dan tindak lanjuti booking terdampak.</p></div>}
      {children}
    </WarningContext.Provider>
  );
}

type Props = {
  serverAction: (previous: AdminFormResult, form: FormData) => Promise<AdminFormResult>;
  children: ReactNode;
  submitLabel: string;
  successMessage?: string;
  wibFields?: string[];
  danger?: boolean;
  disabled?: boolean;
  onSuccess?: () => void;
  onError?: (result: AdminFormResult) => void;
};

export default function AdminForm({
  serverAction, children, submitLabel, successMessage = "Perubahan berhasil disimpan.",
  wibFields = [], danger = false, disabled = false, onSuccess, onError,
}: Props) {
  const router = useRouter();
  const publishWarning = useContext(WarningContext);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  useEffect(() => { onSuccessRef.current = onSuccess; }, [onSuccess]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);
  const [result, formAction, pending] = useActionState<AdminFormResult, FormData>(
    async (previous, form) => {
      // datetime-local tidak memiliki zona; selalu tafsirkan sebagai WIB, bukan zona browser.
      for (const field of wibFields) {
        const value = form.get(field);
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
          return { error: "Isi tanggal dan jam cuti dengan format yang valid (WIB)." };
        }
        form.set(field, `${value}:00+07:00`);
      }
      let next: AdminFormResult;
      try {
        next = await serverAction(previous, form);
      } catch {
        next = { error: "Permintaan tidak dapat diproses. Periksa data terbaru sebelum mencoba lagi." };
      }
      // Layout menyimpan warning sekalipun form penghapusan hilang setelah revalidasi.
      publishWarning?.(next.warning ?? "");
      if (next.error) onErrorRef.current?.(next);
      return next;
    },
    {},
  );

  useEffect(() => {
    if (result.ok) {
      router.refresh();
      onSuccessRef.current?.();
    }
  }, [result, router]);

  return (
    <form action={formAction} className="space-y-3" aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0 space-y-3 disabled:opacity-60">
        {children}
        <button
          type="submit"
          disabled={pending || disabled}
          className={`${danger ? btnDanger : btnPrimary} w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto`}
        >
          {pending ? "Memproses…" : submitLabel}
        </button>
      </fieldset>
      {result.error && <p role="alert" aria-live="assertive" className="text-sm text-red-700">{result.error}</p>}
      {result.warning && !publishWarning && <p role="alert" aria-live="polite" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">{result.warning}</p>}
      {result.ok && <p role="status" aria-live="polite" className="text-sm text-green-700">{successMessage}{result.count !== undefined ? ` Jumlah: ${result.count}.` : ""}</p>}
    </form>
  );
}
