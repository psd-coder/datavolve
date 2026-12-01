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
          "Tiny, type-safe evolutions for versioned data. Storage-agnostic, dependency-free.",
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
      logo: "./src/assets/logo.svg",
      meta: {
        icon: "./src/assets/favicon.svg",
        og: {
          image: {
            logo: "./src/assets/og-logo.svg",
          },
        },
      },
      theme: { hue: 43, saturation: 50 },
    }),
  ],
});
