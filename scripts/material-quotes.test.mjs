import { expect, test } from "bun:test";

import { content, LANGS } from "../src/i18n";
import { areaResult } from "../src/lib/templates";

for (const lang of LANGS) {
  const { areas, products, t } = content(lang);

  for (const area of areas) {
    test(`material quote carries the selected system for ${lang}/${area.id}`, async () => {
      const links = [];
      await new HTMLRewriter()
        .on(".cta-row a", {
          element(link) {
            links.push(new URL(link.getAttribute("href")));
          },
        })
        .transform(new Response(areaResult(area, t, products)))
        .text();

      expect(links).toHaveLength(2);
      const [quote, survey] = links;
      expect(quote.hostname).toBe("wa.me");
      const draft = quote.searchParams.get("text");
      expect(draft).toContain(area.title.toLowerCase());
      for (const [name] of area.sys) expect(draft).toContain(name);
      expect(draft).not.toMatch(/\{(?:x|products)\}/);
      expect(survey.searchParams.get("text")).toBe(
        t.wa.survey.replace("{x}", area.title.toLowerCase()),
      );
    });
  }
}
