import type { Metadata } from "next";

// Everything under /admin is private, whatever the site-wide indexing switch says.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
