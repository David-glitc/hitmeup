import Link from "next/link";
import { Rocket, Zap, Shield, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PLATFORM_HOST, SITE_DOMAIN } from "@/lib/site-brand";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500 text-sm font-bold text-black">
              H
            </div>
            <span className="font-semibold">hitmeup</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-zinc-400 hover:text-white">
              Login
            </Link>
            <Button asChild size="sm">
              <Link href="/try">Try free</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-4 py-1.5 text-sm text-green-400">
            <Zap className="h-4 w-4" />
            Agent HTML outputs live in seconds
          </div>
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
            Deploy static sites
            <br />
            <span className="text-green-500">instantly</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400">
            Paste AI-generated HTML, upload a zip, or edit live. Free 2MB guest hosting
            on {SITE_DOMAIN} subdomains. Full accounts from $5 USDC.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button asChild size="lg">
              <Link href="/try">
                <Rocket className="h-5 w-5" />
                Try free — 2MB
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/signup">Get account — $5 USDC</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="bg-zinc-900/50">
              <CardContent className="pt-6">
                <Zap className="mb-4 h-8 w-8 text-green-500" />
                <h3 className="font-semibold">Live in seconds</h3>
                <p className="mt-2 text-sm text-zinc-400">
                  Paste LLM HTML output, preview instantly, deploy to your subdomain.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900/50">
              <CardContent className="pt-6">
                <Shield className="mb-4 h-8 w-8 text-green-500" />
                <h3 className="font-semibold">Encrypted storage</h3>
                <p className="mt-2 text-sm text-zinc-400">
                  Files encrypted at rest with per-site keys. Your static assets stay private.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900/50">
              <CardContent className="pt-6">
                <Globe className="mb-4 h-8 w-8 text-green-500" />
                <h3 className="font-semibold">Custom domains</h3>
                <p className="mt-2 text-sm text-zinc-400">
                  Free subdomains on {SITE_DOMAIN}. Custom domains for $10 USDC lifetime.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800 py-8 text-center text-sm text-zinc-500">
        {PLATFORM_HOST} — static hosting made simple
      </footer>
    </div>
  );
}
