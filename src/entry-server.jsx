// Build-time entry for scripts/prerender.mjs: renders one route to an HTML string.
// Not shipped to the browser; `vite build --ssr` bundles it into dist-ssr/.
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import { posts, pages, works } from "./blog/posts";
import zh from "./i18n/zh.json";

export function render(path) {
  return renderToString(<App path={path} />);
}

import { social } from "./config/social";

const ORIGIN = "https://kentshen.com";
const person = {
  "@type": "Person",
  "@id": `${ORIGIN}/#person`,
  name: "Kent Shen",
  url: `${ORIGIN}/about`,
  sameAs: [`https://www.threads.com/@${social.threads}`, `https://www.instagram.com/${social.instagram}/`],
  address: { "@type": "PostalAddress", addressLocality: "Kaohsiung", addressCountry: "TW" },
};
const crumbs = (...items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGIN + path })),
});
const latest = posts[0] ? posts[0].date : "";
// Google wants a full ISO 8601 time with a zone; posts only carry a date (Taiwan time).
const isoTime = (d) => `${d}T00:00:00+08:00`;

// Every URL that gets its own static HTML file, with the title, description and
// structured data that go into its <head>. Search engines and link previews read
// these without running any JavaScript.
export function routes() {
  const site = zh.meta.title;
  const list = [
    {
      path: "/",
      title: `${site}｜高雄個人開發者 Kent Shen 的作品與開發筆記`,
      description: zh.meta.description,
      lastmod: latest,
      jsonld: [
        { "@type": "WebSite", "@id": `${ORIGIN}/#website`, name: site, url: `${ORIGIN}/`, inLanguage: "zh-Hant", publisher: { "@id": person["@id"] } },
        person,
        {
          "@type": "ItemList",
          name: zh.ui.works.heading,
          itemListElement: zh.products.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "SoftwareApplication", name: p.title, description: p.tagline, url: p.links[0].url, image: p.thumbnail, applicationCategory: p.kind === "Chrome 外掛" ? "BrowserApplication" : "WebApplication", operatingSystem: p.kind === "Chrome 外掛" ? "Chrome" : "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "TWD" } },
          })),
        },
      ],
    },
    {
      path: "/blog",
      title: `Blog — ${site}`,
      description: zh.ui.home.blog.desc,
      lastmod: latest,
      jsonld: [
        { "@type": "Blog", name: `Blog — ${site}`, url: `${ORIGIN}/blog`, inLanguage: "zh-Hant", author: { "@id": person["@id"] } },
        crumbs(["首頁", "/"], ["Blog", "/blog"]),
      ],
    },
    { path: "/contact", title: `${zh.ui.contact.heading} — ${site}`, description: zh.ui.home.contact.desc, jsonld: [crumbs(["首頁", "/"], [zh.ui.contact.heading, "/contact"])] },
  ];
  for (const p of pages) {
    const jsonld = [crumbs(["首頁", "/"], [p.title, `/${p.slug}`])];
    if (p.slug === "about") jsonld.push({ "@type": "ProfilePage", mainEntity: person, dateModified: p.updated ? isoTime(p.updated) : undefined });
    list.push({ path: `/${p.slug}`, title: `${p.title} — ${site}`, description: p.summary || zh.meta.description, lastmod: p.updated, jsonld });
  }
  for (const w of works) {
    const prod = zh.products.find((x) => x.id === w.slug);
    if (!prod) continue;
    const url = `${ORIGIN}/works/${w.slug}`;
    list.push({
      path: `/works/${w.slug}`,
      title: `${w.title}｜${prod.tagline.split("，")[0].split("。")[0]} — ${site}`,
      description: w.summary,
      lastmod: w.updated,
      jsonld: [
        {
          "@type": "SoftwareApplication",
          name: w.title,
          description: w.summary,
          url,
          image: prod.thumbnail,
          sameAs: prod.links[0].url,
          inLanguage: "zh-Hant",
          applicationCategory: prod.kind === "Chrome 外掛" ? "BrowserApplication" : "WebApplication",
          operatingSystem: prod.kind === "Chrome 外掛" ? "Chrome" : "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "TWD" },
          author: person,
          dateModified: isoTime(w.updated),
        },
        crumbs(["首頁", "/"], ["作品", "/#works"], [w.title, `/works/${w.slug}`]),
      ],
    });
  }
  for (const p of posts) {
    const url = `${ORIGIN}/blog/${p.slug}`;
    list.push({
      path: `/blog/${p.slug}`,
      title: `${p.title} — ${site}`,
      description: p.summary || zh.meta.description,
      type: "article",
      published: isoTime(p.date),
      tags: p.tags,
      lastmod: p.date,
      jsonld: [
        {
          "@type": "BlogPosting",
          headline: p.title,
          description: p.summary,
          datePublished: isoTime(p.date),
          dateModified: isoTime(p.date),
          inLanguage: "zh-Hant",
          keywords: p.tags.join(", "),
          url,
          mainEntityOfPage: url,
          image: `${ORIGIN}/og-image.png`,
          author: person,
          publisher: { "@id": person["@id"] },
        },
        crumbs(["首頁", "/"], ["Blog", "/blog"], [p.title, `/blog/${p.slug}`]),
      ],
    });
  }
  return list;
}

// /llms.txt (https://llmstxt.org): a plain-Markdown map of the site for AI assistants.
// One entry per work, in the homepage order: what it is, where it lives, when to use it.
export function llmsTxt() {
  const lines = [
    `# ${zh.meta.title}`,
    "",
    `> ${zh.meta.description}所有工具都免費使用；下面列出每個工具的用途、網址與適用情境。`,
    "",
    "## 工具",
    "",
  ];
  for (const prod of zh.products) {
    const w = works.find((x) => x.slug === prod.id);
    if (!w) continue;
    lines.push(`- [${w.title}](${prod.links[0].url})：${w.summary}`);
    lines.push(`  - 類型：${prod.kind}`);
    if (w.useFor) lines.push(`  - 適用情境：${w.useFor}`);
    lines.push(`  - 介紹：${ORIGIN}/works/${w.slug}`);
  }
  lines.push("", "## 其他", "");
  lines.push(`- [Blog](${ORIGIN}/blog)：做工具時踩過的坑、設計取捨與使用教學`);
  lines.push(`- [RSS](${ORIGIN}/rss.xml)`);
  lines.push(`- [Sitemap](${ORIGIN}/sitemap.xml)`);
  return lines.join("\n") + "\n";
}

// Feed items for /rss.xml, newest first.
export function feed() {
  return posts.map((p) => ({ slug: p.slug, title: p.title, date: p.date, summary: p.summary, tags: p.tags }));
}
