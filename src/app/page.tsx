"use client";

import { useState } from "react";

interface CheckResult {
  category: string;
  name: string;
  status: "pass" | "warn" | "fail";
  message: string;
  fix?: string;
}

const CHECKS: { category: string; name: string; check: (code: string) => CheckResult }[] = [
  {
    category: "Performance",
    name: "Lazy loading images",
    check: (code) => {
      const imgTags = (code.match(/<img/g) || []).length;
      const lazyTags = (code.match(/loading=["']lazy["']/g) || []).length;
      if (imgTags === 0) return { category: "Performance", name: "Lazy loading images", status: "pass", message: "No img tags found" };
      if (lazyTags >= imgTags * 0.5) return { category: "Performance", name: "Lazy loading images", status: "pass", message: `${lazyTags}/${imgTags} images have lazy loading` };
      return { category: "Performance", name: "Lazy loading images", status: "warn", message: `Only ${lazyTags}/${imgTags} images have lazy loading`, fix: 'Add loading="lazy" to below-fold images' };
    },
  },
  {
    category: "Performance",
    name: "Image dimensions",
    check: (code) => {
      const imgs = code.match(/<img[^>]*>/g) || [];
      const noSize = imgs.filter((i) => !i.includes("width") || !i.includes("height"));
      if (noSize.length === 0) return { category: "Performance", name: "Image dimensions", status: "pass", message: "All images have dimensions" };
      return { category: "Performance", name: "Image dimensions", status: "warn", message: `${noSize.length} images missing width/height`, fix: "Add width and height attributes to prevent CLS" };
    },
  },
  {
    category: "SEO",
    name: "Meta title",
    check: (code) => code.includes("<title") || code.includes("seo.title")
      ? { category: "SEO", name: "Meta title", status: "pass", message: "Title tag found" }
      : { category: "SEO", name: "Meta title", status: "fail", message: "No title tag found", fix: "Add {{ page_title }} in <title> tag" },
  },
  {
    category: "SEO",
    name: "Meta description",
    check: (code) => code.includes('name="description"') || code.includes("page_description")
      ? { category: "SEO", name: "Meta description", status: "pass", message: "Meta description found" }
      : { category: "SEO", name: "Meta description", status: "fail", message: "No meta description", fix: 'Add <meta name="description" content="{{ page_description }}">' },
  },
  {
    category: "SEO",
    name: "Open Graph tags",
    check: (code) => code.includes("og:title") && code.includes("og:image")
      ? { category: "SEO", name: "Open Graph tags", status: "pass", message: "OG tags found" }
      : { category: "SEO", name: "Open Graph tags", status: "warn", message: "Missing OG tags", fix: "Add og:title, og:description, og:image meta tags" },
  },
  {
    category: "Accessibility",
    name: "Alt text on images",
    check: (code) => {
      const imgs = code.match(/<img[^>]*>/g) || [];
      const noAlt = imgs.filter((i) => !i.includes("alt=") && !i.includes("alt ="));
      if (imgs.length === 0) return { category: "Accessibility", name: "Alt text on images", status: "pass", message: "No images" };
      if (noAlt.length === 0) return { category: "Accessibility", name: "Alt text on images", status: "pass", message: "All images have alt text" };
      return { category: "Accessibility", name: "Alt text on images", status: "fail", message: `${noAlt.length} images missing alt text`, fix: 'Add alt="{{ image.alt }}" to all img tags' };
    },
  },
  {
    category: "Accessibility",
    name: "Skip to content link",
    check: (code) => code.includes("skip-to-content") || code.includes("skip-link")
      ? { category: "Accessibility", name: "Skip to content link", status: "pass", message: "Skip link found" }
      : { category: "Accessibility", name: "Skip to content link", status: "warn", message: "No skip-to-content link", fix: "Add a skip navigation link for keyboard users" },
  },
  {
    category: "Liquid",
    name: "Deprecated filters",
    check: (code) => {
      const deprecated = ["| img_url", "| money_without_currency", "| json "].filter((d) => code.includes(d));
      if (deprecated.length === 0) return { category: "Liquid", name: "Deprecated filters", status: "pass", message: "No deprecated filters" };
      return { category: "Liquid", name: "Deprecated filters", status: "warn", message: `Found: ${deprecated.join(", ")}`, fix: "Use image_url, money, | json filters instead" };
    },
  },
  {
    category: "Liquid",
    name: "Content for header",
    check: (code) => code.includes("content_for_header")
      ? { category: "Liquid", name: "Content for header", status: "pass", message: "{{ content_for_header }} found" }
      : { category: "Liquid", name: "Content for header", status: "fail", message: "Missing {{ content_for_header }}", fix: "Add {{ content_for_header }} to theme.liquid <head>" },
  },
];

export default function Home() {
  const [code, setCode] = useState("");
  const [results, setResults] = useState<CheckResult[]>([]);
  const [hasRun, setHasRun] = useState(false);

  const runChecks = () => {
    setResults(CHECKS.map((c) => c.check(code)));
    setHasRun(true);
  };

  const passCount = results.filter((r) => r.status === "pass").length;
  const warnCount = results.filter((r) => r.status === "warn").length;
  const failCount = results.filter((r) => r.status === "fail").length;
  const score = results.length ? Math.round((passCount / results.length) * 100) : 0;

  const statusIcon = { pass: "✅", warn: "⚠️", fail: "❌" };
  const statusColor = { pass: "border-green-200 dark:border-green-800", warn: "border-yellow-200 dark:border-yellow-800", fail: "border-red-200 dark:border-red-800" };

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">🔍 Shopify Theme Checker</h1>
        <p className="text-gray-500">Paste your Liquid template code to check for common issues</p>

        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 space-y-4">
          <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={12}
            className="w-full rounded border px-3 py-2 font-mono text-sm dark:bg-gray-800"
            placeholder="Paste your theme.liquid, product.liquid, or any Liquid template code here..." />
          <button onClick={runChecks} disabled={!code.trim()}
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold disabled:opacity-50">
            🔍 Run Checks ({CHECKS.length} checks)
          </button>
        </div>

        {hasRun && (
          <>
            {/* Score */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 text-center">
                <p className={`text-4xl font-bold ${score >= 80 ? "text-green-600" : score >= 50 ? "text-yellow-600" : "text-red-600"}`}>{score}%</p>
                <p className="text-xs text-gray-400">Score</p>
              </div>
              <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 text-center">
                <p className="text-4xl font-bold text-green-600">{passCount}</p>
                <p className="text-xs text-gray-400">Passed</p>
              </div>
              <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 text-center">
                <p className="text-4xl font-bold text-yellow-600">{warnCount}</p>
                <p className="text-xs text-gray-400">Warnings</p>
              </div>
              <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 text-center">
                <p className="text-4xl font-bold text-red-600">{failCount}</p>
                <p className="text-xs text-gray-400">Failed</p>
              </div>
            </div>

            {/* Results */}
            <div className="space-y-2">
              {results.map((r, i) => (
                <div key={i} className={`bg-white dark:bg-gray-900 rounded-xl p-4 border-l-4 ${statusColor[r.status]} border border-gray-200 dark:border-gray-800`}>
                  <div className="flex items-center gap-3">
                    <span>{statusIcon[r.status]}</span>
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <span className="font-medium text-sm">{r.name}</span>
                        <span className="text-xs text-gray-400">{r.category}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{r.message}</p>
                      {r.fix && <p className="text-xs text-blue-500 mt-1">💡 {r.fix}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
