import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";

// Next.js does not re-run a layout when client navigation only changes the
// page below it, so the admin layout's check alone does not protect admin
// pages. Every admin page calls this itself. cache() dedupes the lookups
// when the layout and the page both call it in the same request.
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { id: true, username: true, role: true },
  });

  if (!user || user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return user;
});
