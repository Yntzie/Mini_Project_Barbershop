"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { registerAction, type AuthActionResult } from "../actions";
import { safePath } from "@/lib/safe-path";
import { inputClass, labelClass, btnPrimary } from "@/components/ui";

const initialState: AuthActionResult = {};
function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  const callbackUrl = safePath(useSearchParams().get("callbackUrl"));
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Daftar Akun</h1>
      <p className="my-4 text-sm">Sudah punya akun? <Link className="text-blue-700 underline" href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Masuk</Link></p>
      {state.error && <p role="alert" aria-live="polite" className="mb-4 text-red-700">{state.error}</p>}
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <div><label htmlFor="name" className={labelClass}>Nama</label><input id="name" name="name" autoComplete="name" required minLength={2} maxLength={60} className={inputClass} /></div>
        <div><label htmlFor="email" className={labelClass}>Email</label><input id="email" name="email" type="email" autoComplete="email" required className={inputClass} /></div>
        <div><label htmlFor="password" className={labelClass}>Password</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={inputClass} /></div>
        <div><label htmlFor="phone" className={labelClass}>Nomor Telepon (opsional)</label><input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} className={inputClass} /></div>
        <button disabled={pending} className={`w-full ${btnPrimary}`}>{pending ? "Mendaftar..." : "Daftar"}</button>
      </form>
    </div>
  );
}
export default function RegisterPage() {
  return <Suspense fallback={<p role="status" className="p-6">Memuat form...</p>}><RegisterForm /></Suspense>;
}
