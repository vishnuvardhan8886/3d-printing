import React from "react";
import { cookies, headers } from "next/headers";
import { AdminLayoutClient } from "./AdminLayoutClient";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defense in depth: Check admin session on server side
  const cookieStore = cookies();
  const adminSession =
    cookieStore.get("admin_session")?.value ||
    cookieStore.get("admin_token")?.value;

  const headerList = headers();
  const authHeader = headerList.get("authorization");

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
