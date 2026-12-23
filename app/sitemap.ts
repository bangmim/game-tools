import type { MetadataRoute } from "next";
import { GAMES } from "@/data/games";
import { hasBeginnerChecklist } from "@/data/games/beginner";
import {
  GACHA_GUIDE_UPDATED_AT,
  GAME_PAGES_UPDATED_AT,
  HOME_UPDATED_AT,
  PRIVACY_UPDATED_AT,
  latestCouponUpdate,
} from "@/lib/content-dates";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: latestCouponUpdate(GAMES, HOME_UPDATED_AT),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/guides/gacha-probability/`,
      lastModified: GACHA_GUIDE_UPDATED_AT,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy/`,
      lastModified: PRIVACY_UPDATED_AT,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
  for (const g of GAMES) {
    if (!g.indexable) continue;
    const couponUpdatedAt = latestCouponUpdate([g], GAME_PAGES_UPDATED_AT);
    base.push(
      {
        url: `${SITE_URL}/${g.slug}/`,
        lastModified: couponUpdatedAt,
        changeFrequency: "weekly",
        priority: 0.9,
      },
      {
        url: `${SITE_URL}/${g.slug}/coupon/`,
        lastModified: couponUpdatedAt,
        changeFrequency: "daily",
        priority: 0.9,
      },
    );
    if (g.ratePresets.length > 0) {
      base.push({
        url: `${SITE_URL}/${g.slug}/gacha/`,
        lastModified: GAME_PAGES_UPDATED_AT,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
    if (hasBeginnerChecklist(g.slug)) {
      base.push({
        url: `${SITE_URL}/${g.slug}/beginner/`,
        lastModified: GAME_PAGES_UPDATED_AT,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }
  return base;
}
