import { Suspense } from "react";
import "./admin.css";

// Admin pages read the login cookie on every request, so they render per request inside this boundary.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<p className="p-6">Loading…</p>}>{children}</Suspense>;
}
