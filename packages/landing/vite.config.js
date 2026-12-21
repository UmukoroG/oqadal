import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

// One entry per page. Each page lives in its own folder so URLs read /security/, /pricing/ ...
const pages = ["", "how-it-works", "security", "integrations", "roi", "pricing", "about", "contact"];

const partial = (name) => readFileSync(resolve(root, "partials", `${name}.html`), "utf8");

// Swaps <!--#nav-->, <!--#cta--> and <!--#footer--> for the shared markup,
// and marks the current page's nav link with aria-current.
function partials() {
  return {
    name: "oqadal-partials",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const route = ctx.path.replace(/index\.html$/, "");
        const nav = partial("nav").replace(`<a href="${route}">`, `<a href="${route}" aria-current="page">`);
        return html
          .replace("<!--#nav-->", nav)
          .replace("<!--#cta-->", partial("cta"))
          .replace("<!--#footer-->", partial("footer"));
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.includes(`${root}/partials/`)) server.ws.send({ type: "full-reload" });
    },
  };
}

export default defineConfig({
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((p) => [p || "home", resolve(root, p, "index.html")]),
      ),
    },
  },
});
