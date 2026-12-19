import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "KAI Developer Mode — Sign in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-navy px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
