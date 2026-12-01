import type { Game } from "./types";

export const tempal: Game = {
  indexable: false,
  slug: "tempal",
  name: "템빨: 오버기어드",
  publisher: "넥슨",
  releasedAt: "2026-11-26",
  tagline: null,
  couponUrl: null,
  probabilityUrl: null,
  ratePresets: [0.5, 1, 3],
  triesPresets: [10, 50, 100],
  coupons: [
    {
      code: "THANKYOUSTORENO1",
      reward: "행운 상자, 경험치 물약 및 강화·연금·보석 재료",
      expiresAt: "2026-12-10T00:00:00+09:00",
      unlimited: false,
      verifiedAt: "2026-12-01",
      sourceUrl: "https://temppal.nexon.com/news/notice/3591507",
      collectedAt: "2026-12-01",
    },
  ],
  keywords: [
    "템빨",
    "템빨 오버기어드",
    "템빨 쿠폰",
    "템빨 뽑기 확률",
    "템빨 사전등록",
    "템빨 출시일",
  ],
};
