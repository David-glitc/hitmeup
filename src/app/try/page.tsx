"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HtmlEditor } from "@/components/editor/html-editor";

const GUEST_QUOTA = 2 * 1024 * 1024;

export default function TryPage() {
  const [ready, setReady] = useState(false);
  const quota = GUEST_QUOTA;

  useEffect(() => {
    fetch("/api/guest/session", { method: "POST" }).then(() => setReady(true));
  }, []);

  return (
    <div className="min-h-screen bg-[#141414]">
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500 text-sm font-bold text-black">
              H
            </div>
            <span className="font-semibold text-white">hitmeup</span>
          </Link>
          <p className="text-sm text-zinc-400">Guest mode — 2MB free</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-white">Deploy your HTML</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Paste AI output, edit live, or drop a zip. Goes live on chessonchain.online in seconds.
          </p>
        </div>

        {ready ? (
          <HtmlEditor quotaBytes={quota} createSiteOnDeploy />
        ) : (
          <div className="flex h-64 items-center justify-center text-zinc-400">
            Setting up guest session...
          </div>
        )}
      </main>
    </div>
  );
}
