import type { Game } from "./types";

export const petitPlanet: Game = {
  slug: "petit-planet",
  name: "쁘띠플래닛",
  publisher: "호요버스",
  releasedAt: "2026-12-04",
  tagline: "작은 행성을 꾸미고 농사, 낚시, 요리를 즐기며 이웃과 교류하는 생활 시뮬레이션.",
  indexable: true,
  couponUrl: "https://planet.hoyoverse.com/ko-kr/redeem",
  probabilityUrl: null,
  ratePresets: [],
  triesPresets: [],
  coupons: [
    {
      code: "CUPTPL1204",
      reward: "쿼츠 1개, 돌 10개, 도우 100개",
      expiresAt: "2027-02-25T00:59:59+09:00",
      verifiedAt: "2026-12-09",
      collectedAt: "2026-12-09",
      sourceUrl: "https://x.com/PetitPlanetGame/status/2128678287602037086",
    },
    {
      code: "PTPL1204",
      reward: "큐리오 바다 호루라기 10개",
      expiresAt: "2027-01-03T11:00:00+09:00",
      verifiedAt: "2026-12-07",
      collectedAt: "2026-12-07",
      sourceUrl: "https://planet.hoyoverse.com/en-us/?shareCode=CJ73QZ2N",
    },
  ],
  keywords: ["쁘띠플래닛", "쁘띠플래닛 쿠폰", "Petit Planet", "PTPL1204"],
};
