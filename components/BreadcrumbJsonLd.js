import { buildBreadcrumbJsonLd } from "../lib/seoLinks.mjs";

// 輸出 schema.org BreadcrumbList（首頁會自動放在第一層）。items: [{ name, path }]
export default function BreadcrumbJsonLd({ items }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(items)) }}
    />
  );
}
