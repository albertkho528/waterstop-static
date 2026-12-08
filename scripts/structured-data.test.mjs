import { readFile } from "node:fs/promises";

import { expect, test } from "bun:test";

const homes = ["/", "/en/", "/zh/"];
const catalogues = ["/produk/", "/en/products/", "/zh/products/"];

for (const route of [...homes, ...catalogues]) {
  test(`structured data on ${route}`, async () => {
    const html = await readFile(`dist${route}index.html`, "utf8");
    const types = new Set();
    let block = "";
    await new HTMLRewriter()
      .on('script[type="application/ld+json"]', {
        element(element) {
          block = "";
          element.onEndTag(() => {
            JSON.parse(block, (key, value) => {
              if (key === "@type") {
                for (const type of [value].flat()) types.add(type);
              }
              return value;
            });
          });
        },
        text(chunk) {
          block += chunk.text;
        },
      })
      .transform(new Response(html))
      .text();

    expect(types.has("WebPage")).toBe(true);
    expect(types.has("Product")).toBe(false);
    if (homes.includes(route)) {
      for (const type of ["Store", "HomeAndConstructionBusiness", "Service"]) {
        expect(types.has(type)).toBe(true);
      }
    }
  });
}
