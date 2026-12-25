import type { MetadataRoute } from "next";
import { getAllDocs, getDocSections } from "@/lib/docs";
import { docUpdated } from "@/lib/doc-dates";
import { SITE_URL, siteUrl } from "@/lib/site";

// lastModified only where git knows when the page changed (lib/doc-dates.ts).
// The build date would mark every page as changed on each deploy, which is
// worse than saying nothing.
export default function sitemap(): MetadataRoute.Sitemap {
  const docs = getAllDocs();

  // Each section has its own page listing its pages, /docs/<section>.
  const sectionPages = getDocSections().map((section) => ({
    url: siteUrl(`/docs/${section.slug}`),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const docPages = docs.map((doc) => ({
    url: siteUrl(`/docs/${doc.slug}`),
    ...(docUpdated(doc.slug) ? { lastModified: docUpdated(doc.slug) } : {}),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    // One page per kind of reader.
    ...["hosting-providers", "organisations", "small-business", "homelab"].map((page) => ({
      url: siteUrl(`/${page}`),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    {
      url: siteUrl("/docs"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: siteUrl("/download"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: siteUrl("/choose"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: siteUrl("/brand"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: siteUrl("/support"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: siteUrl("/changelog"),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: siteUrl("/about"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: siteUrl("/press"),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    ...sectionPages,
    ...docPages,
  ];
}
