import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAMES } from "../data/games";
import { petitPlanet } from "../data/games/petit-planet";
import { GAME_PAGES_UPDATED_AT, PRIVACY_UPDATED_AT, latestCouponUpdate } from "../lib/content-dates";

test("every indexable game is in the sitemap; the rest are noindex and absent", () => {
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  assert.doesNotMatch(sitemap, /game-tools\.example\.com/);
  for (const slug of ["dokkaebi", "eclipse", "tempal"]) assert.ok(GAMES.some((g) => g.slug === slug && g.indexable), slug);
  for (const game of GAMES) {
    const html = readFileSync(`out/${game.slug}/coupon/index.html`, "utf8");
    if (game.indexable) {
      assert.match(sitemap, new RegExp(`/${game.slug}/coupon/`));
      assert.doesNotMatch(html, /content="noindex/);
    } else {
      assert.doesNotMatch(sitemap, new RegExp(`/${game.slug}/`));
      assert.match(html, /<meta name="robots" content="noindex, follow"/);
    }
  }
});

test("production metadata points search engines to the live site", () => {
  const robots = readFileSync("out/robots.txt", "utf8");
  const eclipse = readFileSync("out/eclipse/index.html", "utf8");
  const layoutSource = readFileSync("app/layout.tsx", "utf8");

  assert.match(robots, /Sitemap: https:\/\/gameting\.netlify\.app\/sitemap\.xml/);
  assert.match(eclipse, /<link rel="canonical" href="https:\/\/gameting\.netlify\.app\/eclipse\/"/);
  assert.doesNotMatch(eclipse, /game-tools\.example\.com/);
  assert.match(layoutSource, /gameting:internal-traffic/);
  assert.match(layoutSource, /ga-disable-/);
});

test("private analytics dashboard is exported but excluded from search", () => {
  const robots = readFileSync("out/robots.txt", "utf8");
  const dashboard = readFileSync("out/admin/analytics/index.html", "utf8");

  assert.match(robots, /Disallow: \/admin\//);
  assert.match(dashboard, /<meta name="robots" content="noindex, nofollow, nocache"/);
  assert.match(dashboard, /GA4 운영 대시보드/);
  assert.doesNotMatch(dashboard, /GA4_SERVICE_ACCOUNT_PRIVATE_KEY/);
});

test("seven discovered pages have unique intent, one H1, canonical and sitemap coverage", () => {
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  const routes = [
    "dokkaebi",
    "dokkaebi/beginner",
    "dokkaebi/coupon",
    "dokkaebi/gacha",
    "eclipse",
    "eclipse/coupon",
    "eclipse/gacha",
  ];
  const titles = new Set<string>();
  const headings = new Set<string>();

  for (const route of routes) {
    const html = readFileSync(`out/${route}/index.html`, "utf8");
    const normalized = html.replace(/<!--.*?-->/g, "");
    const title = normalized.match(/<title>([^<]+)<\/title>/)?.[1];
    const heading = normalized.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];

    assert.ok(title, `${route} needs a title`);
    assert.ok(heading, `${route} needs a visible H1`);
    assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `${route} needs exactly one H1`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://gameting\\.netlify\\.app/${route}/"`));
    assert.match(sitemap, new RegExp(`https://gameting\\.netlify\\.app/${route}/`));
    titles.add(title);
    headings.add(heading);
  }

  assert.equal(titles.size, routes.length);
  assert.equal(headings.size, routes.length);
  assert.match(readFileSync("out/dokkaebi/coupon/index.html", "utf8"), /FAQPage/);
  assert.match(readFileSync("out/eclipse/gacha/index.html", "utf8"), /WebApplication/);
});

test("sitemap uses content dates instead of the build time", () => {
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  const lastmod = (path: string) =>
    sitemap.match(
      new RegExp(`<loc>https://gameting\\.netlify\\.app${path}</loc>\\s*<lastmod>([^<]+)</lastmod>`),
    )?.[1];

  assert.doesNotMatch(sitemap, /<lastmod>[^<]*T[^<]*<\/lastmod>/);
  assert.equal(lastmod("/privacy/"), PRIVACY_UPDATED_AT);
  assert.equal(lastmod("/eclipse/gacha/"), GAME_PAGES_UPDATED_AT);
  assert.equal(lastmod("/petit-planet/coupon/"), latestCouponUpdate([petitPlanet], GAME_PAGES_UPDATED_AT));
});

test("gacha probability guide is linked from home, indexable and in the sitemap", () => {
  const guide = readFileSync("out/guides/gacha-probability/index.html", "utf8");
  assert.match(readFileSync("out/index.html", "utf8"), /href="\/guides\/gacha-probability\/"/);
  assert.match(readFileSync("out/sitemap.xml", "utf8"), /\/guides\/gacha-probability\//);
  assert.match(guide, /<link rel="canonical" href="https:\/\/gameting\.netlify\.app\/guides\/gacha-probability\/"/);
  assert.doesNotMatch(guide, /content="noindex/);
  assert.equal((guide.match(/<h1[ >]/g) ?? []).length, 1);
  for (const value of ["9.56%", "63.40%", "36.60%"]) assert.ok(guide.includes(value), value);
});
