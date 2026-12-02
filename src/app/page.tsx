import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Tv,
  BookOpen,
  Star,
  Smartphone,
  Search,
  NotebookPen,
  Sparkles,
  Check,
  Crown,
  WifiOff,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { InstalledAppRedirect } from "@/components/layout/installed-app-redirect";
import { PREMIUM_DAYS, PREMIUM_PRICE_IDR } from "@/lib/midtrans";
import { AI_DAILY_LIMIT, AI_MONTHLY_LIMIT } from "@/lib/ai/quota";

const premiumPrice = `Rp${PREMIUM_PRICE_IDR.toLocaleString("id-ID")}`;

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const primaryHref = user ? "/dashboard" : "/register";

  return (
    <div className="flex min-h-screen flex-col">
      {user && <InstalledAppRedirect />}
      {/* Header */}
      <header className="px-4">
        <div className="container mx-auto flex h-16 max-w-5xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Image
              src="/icons/icon-192x192.png"
              alt="ViewDex"
              width={28}
              height={28}
              className="rounded-md"
              priority
            />
            <span>
              <span className="text-primary">View</span>Dex
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" className="hidden sm:inline-flex" asChild>
              <Link href="#pricing">Pricing</Link>
            </Button>
            <ThemeToggle />
            {user ? (
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button className="hidden sm:inline-flex" asChild>
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 pt-16 pb-8 sm:pt-24">
        <div className="container mx-auto max-w-3xl text-center">
          <Link
            href="#ai"
            className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            New: update your list by just typing what you watched
          </Link>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance sm:text-5xl md:text-6xl">
            Never lose your place in anything you{" "}
            <span className="text-brand-gradient">watch</span> or{" "}
            <span className="text-brand-gradient">read</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground text-balance">
            Track anime, donghua, movies, manga, manhwa, and manhua in one
            place — one +1 at a time.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" className="bg-brand-gradient border-0 text-white hover:opacity-90" asChild>
              <Link href={primaryHref}>
                {user ? "Go to Dashboard" : "Start tracking — it's free"}
              </Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link href="#pricing">See Premium</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Mockup */}
      <section className="px-4 pb-20" aria-hidden="true">
        <div className="relative mx-auto max-w-2xl">
          <div className="absolute -inset-8 rounded-full bg-brand-gradient opacity-15 blur-3xl" />
          <div className="relative divide-y rounded-2xl border bg-card shadow-lg">
            <MockupRow
              title="One Piece"
              type="Anime"
              unit="EP 1102"
              progress={74}
              thumbClass="from-sky-500 to-indigo-600"
            />
            <MockupRow
              title="Solo Leveling"
              type="Manhwa"
              unit="CH 179"
              progress={90}
              thumbClass="from-violet-500 to-purple-700"
            />
            <MockupRow
              title="Berserk"
              type="Manga"
              unit="CH 375"
              progress={55}
              thumbClass="from-slate-500 to-slate-800"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t px-4 py-16">
        <div className="container mx-auto max-w-4xl">
          <div className="grid gap-10 text-center sm:grid-cols-3">
            <Step
              number="1"
              title="Add your series"
              description="Add anything you're watching or reading, in any format."
            />
            <Step
              number="2"
              title="Hit +1"
              description="One tap when you finish an episode or chapter."
            />
            <Step
              number="3"
              title="Pick up where you left off"
              description="Your progress is always there, on any device."
            />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-muted/40 px-4 py-16">
        <div className="container mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">
            Everything you need, nothing you don&apos;t
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground text-balance">
            All of this is free, with no limit on how many titles you track.
          </p>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Tv}
              title="Track progress"
              description="Episodes and chapters, updated with a single +1."
            />
            <FeatureCard
              icon={BookOpen}
              title="Watch & read"
              description="Anime, donghua, movies, manga, manhwa, manhua, and more."
            />
            <FeatureCard
              icon={Search}
              title="Find it fast"
              description="Search by title, alternative title, description, or your notes."
            />
            <FeatureCard
              icon={NotebookPen}
              title="Keep the details"
              description="Alternative titles, a description, and the site where you watch or read it."
            />
            <FeatureCard
              icon={Star}
              title="Rate & review"
              description="Score your favorites and keep personal notes."
            />
            <FeatureCard
              icon={Smartphone}
              title="Install as an app"
              description="One-tap updates on your phone, with an offline page when you lose signal."
            />
          </div>
        </div>
      </section>

      {/* AI commands */}
      <section id="ai" className="scroll-mt-16 border-t px-4 py-16">
        <div className="container mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Crown className="h-3.5 w-3.5" />
              Premium
            </span>
            <h2 className="mt-4 text-2xl font-bold text-balance sm:text-3xl">
              Just tell ViewDex what you watched
            </h2>
            <p className="mt-4 text-muted-foreground">
              Type a command in plain English or Bahasa Indonesia and the AI
              finds the right titles in your list. Update progress, rate, or
              add new titles — several at once.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              <CheckItem>Nothing changes until you review and confirm</CheckItem>
              <CheckItem>Works across your whole list, not one title at a time</CheckItem>
              <CheckItem>
                Up to {AI_DAILY_LIMIT} commands a day, {AI_MONTHLY_LIMIT} every {PREMIUM_DAYS} days
              </CheckItem>
            </ul>
          </div>
          <AiMockup />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-16 border-t bg-muted/40 px-4 py-16">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">
            Simple pricing
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground text-balance">
            Tracking is free forever. Go Premium when you want the AI to do the typing.
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <PlanCard
              name="Free"
              price="Rp0"
              period="forever"
              features={[
                "Unlimited titles",
                "All media types",
                "+1 progress, ratings & notes",
                "Search, alternative titles & details",
                "Install as an app",
              ]}
              cta={user ? "Go to Dashboard" : "Create free account"}
              href={primaryHref}
            />
            <PlanCard
              highlighted
              name="Premium"
              price={premiumPrice}
              period={`/ ${PREMIUM_DAYS} days`}
              features={[
                "Everything in Free",
                "AI commands to update your list",
                `${AI_DAILY_LIMIT} AI commands a day, ${AI_MONTHLY_LIMIT} per ${PREMIUM_DAYS} days`,
                "Premium badge on your profile",
              ]}
              cta={user ? "Upgrade in Settings" : "Get started"}
              href={user ? "/dashboard/settings" : "/register"}
              note="One-time payment via QRIS or GoPay. No auto-renewal — extend whenever you like."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="border-t px-4 py-20">
          <div className="container mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-balance sm:text-3xl">
              Ready to start tracking?
            </h2>
            <p className="mt-4 text-muted-foreground">
              Join ViewDex today and never forget where you left off.
            </p>
            <Button
              size="lg"
              className="mt-8 bg-brand-gradient border-0 text-white hover:opacity-90"
              asChild
            >
              <Link href="/register">Create Free Account</Link>
            </Button>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t px-4 py-8">
        <div className="container mx-auto flex max-w-5xl flex-col items-center gap-2 text-center">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <WifiOff className="h-3.5 w-3.5" />
            Installed app keeps working with an offline page
          </p>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} ViewDex. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

function MockupRow({
  title,
  type,
  unit,
  progress,
  thumbClass,
}: {
  title: string;
  type: string;
  unit: string;
  progress: number;
  thumbClass: string;
}) {
  return (
    <div className="flex items-center gap-4 p-4">
      <div
        className={`h-14 w-10 shrink-0 rounded-md bg-gradient-to-br ${thumbClass}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate font-semibold">{title}</p>
          <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            {type}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-brand-gradient"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {unit}
        </span>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-sm font-bold text-white">
          +1
        </div>
      </div>
    </div>
  );
}

function AiMockup() {
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-6 rounded-full bg-brand-gradient opacity-10 blur-3xl" />
      <div className="relative rounded-2xl border bg-card p-4 shadow-lg">
        <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2.5 text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">
            update Solo Leveling ke chapter 180, One Piece episode 1103
          </span>
        </div>
        <p className="mt-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Review changes
        </p>
        <div className="mt-2 divide-y rounded-lg border">
          <AiChange title="Solo Leveling" from="CH 179" to="CH 180" />
          <AiChange title="One Piece" from="EP 1102" to="EP 1103" />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <span className="rounded-md border px-3 py-1.5 text-xs font-medium">Cancel</span>
          <span className="rounded-md bg-brand-gradient px-3 py-1.5 text-xs font-medium text-white">
            Apply
          </span>
        </div>
      </div>
    </div>
  );
}

function AiChange({ title, from, to }: { title: string; from: string; to: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
      <span className="truncate font-medium">{title}</span>
      <span className="shrink-0 tabular-nums text-xs">
        <span className="text-muted-foreground line-through">{from}</span>
        <span className="mx-1.5 text-muted-foreground">→</span>
        <span className="font-semibold text-primary">{to}</span>
      </span>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-brand-gradient text-4xl font-bold">{number}</span>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground text-balance">
        {description}
      </p>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function CheckItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>{children}</span>
    </li>
  );
}

function PlanCard({
  name,
  price,
  period,
  features,
  cta,
  href,
  note,
  highlighted = false,
}: {
  name: string;
  price: string;
  period: string;
  features: string[];
  cta: string;
  href: string;
  note?: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-card p-6 ${
        highlighted ? "border-primary shadow-lg ring-1 ring-primary" : ""
      }`}
    >
      <h3 className="flex items-center gap-2 font-semibold">
        {highlighted && <Crown className="h-4 w-4 text-primary" />}
        {name}
      </h3>
      <p className="mt-4">
        <span className="text-4xl font-bold tabular-nums">{price}</span>{" "}
        <span className="text-sm text-muted-foreground">{period}</span>
      </p>
      <ul className="mt-6 flex-1 space-y-3 text-sm">
        {features.map((feature) => (
          <CheckItem key={feature}>{feature}</CheckItem>
        ))}
      </ul>
      <Button
        className={`mt-8 ${highlighted ? "bg-brand-gradient border-0 text-white hover:opacity-90" : ""}`}
        variant={highlighted ? "default" : "outline"}
        asChild
      >
        <Link href={href}>{cta}</Link>
      </Button>
      {note && <p className="mt-3 text-center text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
