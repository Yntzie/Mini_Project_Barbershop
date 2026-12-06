"use server";

import { hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { registerSchema, loginSchema } from "@/lib/validators";
import { safePath } from "@/lib/safe-path";

export interface AuthActionResult { error?: string }

export async function registerAction(_prev: AuthActionResult, formData: FormData): Promise<AuthActionResult> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { name, email, password, phone } = parsed.data;
  const callbackUrl = safePath(formData.get("callbackUrl"));
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return { error: "Email sudah terdaftar" };
  }
  const passwordHash = await hash(password, 12);
  try {
    await prisma.user.create({ data: { name, email, passwordHash, phone } });
  } catch (error) {
    // Pengecekan awal saja tidak cukup untuk pendaftaran bersamaan.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Email sudah terdaftar" };
    }
    throw error;
  }
  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
    }
    // Redirect Next.js dan kegagalan tak terduga tidak boleh ditelan.
    throw error;
  }
  return {};
}

export async function loginAction(_prev: AuthActionResult, formData: FormData): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const callbackUrl = safePath(formData.get("callbackUrl"));
  try {
    await signIn("credentials", { ...parsed.data, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) return { error: "Email atau password salah" };
    throw error;
  }
  return {};
}
