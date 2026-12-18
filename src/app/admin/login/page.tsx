import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getSessionAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getSessionAdmin();
  if (admin) {
    redirect("/admin/dashboard");
  }

  return <AdminLoginForm />;
}
