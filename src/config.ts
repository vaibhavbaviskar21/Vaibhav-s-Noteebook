/**
 * Site config. Edit this file to change where outside articles come from.
 */
export const config = {
  minime: {
    // Set to false to stop pulling articles from Minime.
    enabled: true,

    // The real Minime API. It sends no CORS headers, so the browser can't call it directly:
    // the site calls `proxyPath` instead, which vite.config.ts (dev) forwards here.
    // If you change this, also change the two "minime-api" rewrites in vercel.json (production).
    upstream: "https://minime.vaibhavbaviskar.me/api/public/posts",
    proxyPath: "/minime-api/posts",

    // Where Minime articles appear. If a section with this slug already exists in Supabase
    // (e.g. "blog"), the articles go there; otherwise this section is shown on its own.
    section: { id: "sec-minime", slug: "minime", name: "Minime Articles", icon: "📝" },
  },
};
