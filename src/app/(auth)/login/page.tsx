"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginAction, type AuthActionResult } from "../actions";
import { safePath } from "@/lib/safe-path";
import { inputClass, labelClass, btnPrimary } from "@/components/ui";

const initialState: AuthActionResult = {};
function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const callbackUrl = safePath(useSearchParams().get("callbackUrl"));
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Masuk</h1>
      <p className="my-4 text-sm">Belum punya akun? <Link className="text-blue-700 underline" href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Daftar</Link></p>
      {state.error && <p role="alert" aria-live="polite" className="mb-4 text-red-700">{state.error}</p>}
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <div><label htmlFor="email" className={labelClass}>Email</label><input id="email" name="email" type="email" autoComplete="email" required className={inputClass} /></div>
        <div><label htmlFor="password" className={labelClass}>Password</label><input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={72} className={inputClass} /></div>
        <button disabled={pending} className={`w-full ${btnPrimary}`}>{pending ? "Masuk..." : "Masuk"}</button>
      </form>
    </div>
  );
}
export default function LoginPage() {
  return <Suspense fallback={<p role="status" className="p-6">Memuat form...</p>}><LoginForm /></Suspense>;
}
