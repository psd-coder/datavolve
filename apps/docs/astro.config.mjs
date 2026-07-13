// @ts-check
import { defineConfig } from "astro/config";
import docsTheme from "astro-pigment";

export default defineConfig({
  site: "https://datavolve.psdcoder.dev",
  integrations: [
    docsTheme({
      project: {
        name: "datavolve",
        description:
          "Tiny, type-safe evolutions for versioned data. Storage-agnostic, dependency-free, synchronous.",
        license: {
          name: "MIT",
          url: "https://github.com/psd-coder/datavolve/blob/main/LICENSE.md",
        },
        github: { user: "psd-coder", repository: "datavolve" },
      },
      author: { name: "Pavel Grinchenko", url: "https://x.com/psd_coder" },
      credits: [{ name: "Evil Martians", url: "https://evilmartians.com/" }],
      docs: {
        navLinks: [
          { href: "/", label: "Getting Started" },
          { href: "/api", label: "API" },
        ],
      },
      theme: { hue: 319, saturation: 66 },
    }),
  ],
});
