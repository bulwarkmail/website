import type { MetadataRoute } from "next";
import { SITE_URL, siteUrl } from "@/lib/site";

// The main site. The docs host has its own (app/docs-files/sitemap.xml).
export default function sitemap(): MetadataRoute.Sitemap {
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
  ];
}
