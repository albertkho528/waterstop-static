// sitemap.xml with hreflang pairs for all three languages (generated at build time).
import type { APIRoute } from "astro";

import { catalogPath, DEFAULT_LANG, homePath, HREFLANG, LANGS } from "../i18n";

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL("https://waterstop.id");
  const abs = (p: string) => new URL(p, base).toString();
  const urls = [homePath, catalogPath]
    .flatMap((pathFor) => {
      const alternates = [
        ...LANGS.map(
          (lang) =>
            `    <xhtml:link rel="alternate" hreflang="${HREFLANG[lang]}" href="${abs(pathFor(lang))}"/>`,
        ),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(pathFor(DEFAULT_LANG))}"/>`,
      ].join("\n");
      return LANGS.map(
        (lang) => `  <url>
    <loc>${abs(pathFor(lang))}</loc>
${alternates}
  </url>`,
      );
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
