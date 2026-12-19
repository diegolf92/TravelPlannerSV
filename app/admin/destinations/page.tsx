import type { Metadata } from "next";
import { Suspense } from "react";
import { DestinationsAdmin } from "@/components/admin/destinations-admin";
import { requireAdminPage } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "KAI Developer Mode — Destination photos", robots: { index: false, follow: false } };

// The owner check runs on the server for every request; non-owners are redirected
// before any admin UI is sent.
async function Gate() {
  const email = await requireAdminPage();
  return <DestinationsAdmin email={email} />;
}

export default function AdminDestinationsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-navy text-sm text-muted">Checking access…</div>}>
      <Gate />
    </Suspense>
  );
}
