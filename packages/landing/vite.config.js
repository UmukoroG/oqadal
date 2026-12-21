import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

// One entry per page. Each page lives in its own folder so URLs read /security/, /pricing/ ...
const pages = ["", "how-it-works", "security", "integrations", "roi", "pricing", "about", "contact"];

// Middleware to serve 404.html for unknown routes (runs after Vite's middleware)
function notFoundMiddleware() {
  return {
    name: "not-found-middleware",
    configureServer(server) {
      return () => {
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split("?")[0] || "/";
          const accept = req.headers.accept || "";

          // Only handle HTML requests for unknown routes
          if (accept.includes("text/html")) {
            // Check if this is a known page route
            const cleanUrl = url.replace(/\/$/, "") || "";
            const isKnownPage = pages.some((p) => cleanUrl === `/${p}` || cleanUrl === `/${p}/` || (p === "" && (cleanUrl === "" || cleanUrl === "/")));

            // If it's a known page, let Vite handle it
            if (isKnownPage) {
              next();
              return;
            }

            // Check if file exists
            const filePath = resolve(root, url.slice(1), "index.html");
            const directFile = resolve(root, url.slice(1));
            if (existsSync(filePath) || existsSync(directFile)) {
              next();
              return;
            }

            // Serve 404 for unknown routes
            const notFoundPath = resolve(root, "404.html");
            const html = readFileSync(notFoundPath, "utf8");
            res.statusCode = 404;
            res.setHeader("Content-Type", "text/html");
            server.transformIndexHtml(req.url, html).then((transformed) => {
              res.end(transformed);
            });
            return;
          }
          next();
        });
      };
    },
  };
}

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
  appType: "mpa",
  plugins: [notFoundMiddleware(), partials()],
  build: {
    rollupOptions: {
      input: {
        ...Object.fromEntries(
          pages.map((p) => [p || "home", resolve(root, p, "index.html")]),
        ),
        "404": resolve(root, "404.html"),
      },
    },
  },
});
