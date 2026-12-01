import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { SettingsForm } from "./settings-form";
import { isPremium } from "@/lib/plan";
import { PremiumBadge } from "@/components/plan-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your account settings",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      avatarUrl: true,
      usernameChangedAt: true,
      plan: true,
      planExpiresAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  const { plan, planExpiresAt, ...profile } = user;
  const premium = isPremium({ plan, planExpiresAt });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Plan
            {premium ? <PremiumBadge /> : <Badge variant="secondary">Free</Badge>}
          </CardTitle>
          <CardDescription>
            {premium
              ? planExpiresAt
                ? `Premium is active until ${planExpiresAt.toLocaleDateString()}.`
                : "Premium is active."
              : plan === "PREMIUM" && planExpiresAt
                ? `Your Premium plan ended on ${planExpiresAt.toLocaleDateString()}.`
                : "Premium unlocks AI commands to update your list in plain language."}
          </CardDescription>
        </CardHeader>
        {!premium && (
          <CardContent>
            <Button disabled>Upgrade to Premium · coming soon</Button>
          </CardContent>
        )}
      </Card>

      <SettingsForm user={profile} />
    </div>
  );
}
