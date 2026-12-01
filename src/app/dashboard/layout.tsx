import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { syncUserEmail } from "@/lib/user-sync";
import { isPremium } from "@/lib/plan";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  // Get user from our database
  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      username: true,
      email: true,
      avatarUrl: true,
      role: true,
      plan: true,
      planExpiresAt: true,
    },
  });

  if (!user) {
    // User exists in Supabase but not in our DB - redirect to complete profile
    redirect(`/complete-profile?email=${encodeURIComponent(authUser.email || "")}`);
  }

  if (authUser.email && authUser.email.toLowerCase() !== user.email.toLowerCase()) {
    await syncUserEmail(user.id, authUser.email);
    user.email = authUser.email.toLowerCase();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} isPremium={isPremium(user)} />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 overflow-auto pb-20 md:pb-0">
          <div className="p-4 md:p-6 max-w-7xl">{children}</div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
