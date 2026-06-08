"use client";

import { useCallback, useEffect, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import { Loader2, Upload, Rocket, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/utils";

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Site</title>
  <style>
    body { font-family: system-ui; background: #0a0a0a; color: #fff; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    h1 { color: #22c55e; }
  </style>
</head>
<body>
  <main>
    <h1>Hello from hitmeup</h1>
    <p>Your static site is live.</p>
  </main>
</body>
</html>`;

type DeployState = "idle" | "uploading" | "extracting" | "deploying" | "live" | "error";

interface HtmlEditorProps {
  siteId?: string;
  quotaBytes: number;
  usedBytes?: number;
  onDeploy?: (url: string) => void;
  createSiteOnDeploy?: boolean;
}

export function HtmlEditor({
  siteId: initialSiteId,
  quotaBytes,
  usedBytes = 0,
  onDeploy,
  createSiteOnDeploy = false,
}: HtmlEditorProps) {
  const [htmlCode, setHtmlCode] = useState(DEFAULT_HTML);
  const [preview, setPreview] = useState(DEFAULT_HTML);
  const [siteId, setSiteId] = useState(initialSiteId);
  const [deployState, setDeployState] = useState<DeployState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setPreview(htmlCode), 300);
    return () => clearTimeout(timer);
  }, [htmlCode]);

  const deployHtml = useCallback(async () => {
    setError("");
    setDeployState("deploying");
    setProgress(30);

    try {
      let currentSiteId = siteId;
      if (!currentSiteId && createSiteOnDeploy) {
        const res = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "My Site" }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to create site");
        currentSiteId = data.site.id;
        setSiteId(currentSiteId);
      }

      if (!currentSiteId) throw new Error("No site selected");

      setProgress(60);
      const res = await fetch(`/api/sites/${currentSiteId}/deploy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: htmlCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Deploy failed");

      setProgress(100);
      setDeployState("live");
      setLiveUrl(data.url);
      onDeploy?.(data.url);
    } catch (err) {
      setDeployState("error");
      setError(err instanceof Error ? err.message : "Deploy failed");
    }
  }, [siteId, htmlCode, createSiteOnDeploy, onDeploy]);

  const deployZip = useCallback(async (file: File) => {
    setError("");
    setDeployState("uploading");
    setProgress(10);

    try {
      let currentSiteId = siteId;
      if (!currentSiteId && createSiteOnDeploy) {
        const res = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name.replace(".zip", "") }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to create site");
        currentSiteId = data.site.id;
        setSiteId(currentSiteId);
      }

      if (!currentSiteId) throw new Error("No site selected");

      setDeployState("extracting");
      setProgress(40);

      const form = new FormData();
      form.append("zip", file);

      const res = await fetch(`/api/sites/${currentSiteId}/deploy`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Deploy failed");

      setProgress(100);
      setDeployState("live");
      setLiveUrl(data.url);
      onDeploy?.(data.url);
    } catch (err) {
      setDeployState("error");
      setError(err instanceof Error ? err.message : "Deploy failed");
    }
  }, [siteId, createSiteOnDeploy, onDeploy]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.name.endsWith(".zip")) {
      deployZip(file);
    } else if (file?.name.endsWith(".html") || file?.name.endsWith(".htm")) {
      const reader = new FileReader();
      reader.onload = () => {
        const content = reader.result as string;
        setHtmlCode(content);
        deployHtml();
      };
      reader.readAsText(file);
    } else {
      setError("Upload .html or .zip files only");
      setDeployState("error");
    }
  };

  const isLoading = ["uploading", "extracting", "deploying"].includes(deployState);
  const currentUsed = usedBytes || new TextEncoder().encode(htmlCode).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-zinc-400">
          Storage: <span className="text-green-400">{formatBytes(currentUsed)}</span> / {formatBytes(quotaBytes)}
        </div>
        <div className="flex gap-2">
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".zip,.html,.htm"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.name.endsWith(".zip")) deployZip(file);
                else {
                  const reader = new FileReader();
                  reader.onload = () => setHtmlCode(reader.result as string);
                  reader.readAsText(file);
                }
              }}
            />
            <Button variant="secondary" size="sm" asChild>
              <span><Upload className="h-4 w-4" /> Upload</span>
            </Button>
          </label>
          <Button size="sm" onClick={deployHtml} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Deploy
          </Button>
        </div>
      </div>

      {isLoading && <Progress value={progress} />}

      {deployState === "live" && liveUrl && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-400">
          <CheckCircle2 className="h-4 w-4" />
          Deployed to{" "}
          <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="underline">
            {liveUrl}
          </a>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-4 lg:grid-cols-2 ${dragOver ? "ring-2 ring-green-500 rounded-xl" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-500">Editor</div>
          <CodeMirror
            value={htmlCode}
            height="500px"
            theme={oneDark}
            extensions={[html()]}
            onChange={setHtmlCode}
            className="text-sm"
          />
        </div>
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-500">Live Preview</div>
          <iframe
            srcDoc={preview}
            sandbox="allow-scripts"
            className="h-[500px] w-full bg-white"
            title="Preview"
          />
        </div>
      </div>
    </div>
  );
}
