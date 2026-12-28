import type { Game } from "./types";

export const tempal: Game = {
  indexable: true,
  slug: "tempal",
  name: "템빨: 오버기어드",
  publisher: "넥슨",
  releasedAt: "2026-11-26",
  tagline:
    "넥슨이 서비스하는 PC·모바일 게임. 공식 쿠폰 등록 이력과 소환·강화 확률 공시를 함께 확인할 수 있습니다.",
  couponUrl: "https://coupon.nexon.com/ko-kr/temppal",
  probabilityUrl: "https://m.nexon.com/probability?client_id=MTU0MjkwMQ&language=ko",
  ratePresets: [0.5, 1, 3],
  triesPresets: [10, 50, 100],
  coupons: [
    {
      code: "MERRYSANTA25S2",
      reward: "펫 주얼·클래스·갓 핸드 메모리 11회 소환권 각 1개",
      expiresAt: "2026-12-28T00:00:00+09:00",
      unlimited: false,
      verifiedAt: "2026-12-28",
      sourceUrl: "https://temppal.nexon.com/event/ended/3610402",
      collectedAt: "2026-12-28",
    },
    {
      code: "GIFT1225SNOW26S2",
      reward: "눈꽃 축제 버프 아이템 2종과 장비 강화 상자",
      expiresAt: "2026-12-28T00:00:00+09:00",
      unlimited: false,
      verifiedAt: "2026-12-28",
      sourceUrl: "https://temppal.nexon.com/event/ended/3610402",
      collectedAt: "2026-12-28",
    },
    {
      code: "THANKYOUSTORENO1",
      reward: "행운 상자, 경험치 물약 및 강화·연금·보석 재료",
      expiresAt: "2026-12-10T00:00:00+09:00",
      unlimited: false,
      verifiedAt: "2026-12-28",
      sourceUrl: "https://temppal.nexon.com/news/notice/3591507",
      collectedAt: "2026-12-01",
    },
  ],
  keywords: [
    "템빨",
    "템빨 오버기어드",
    "템빨 쿠폰",
    "템빨 뽑기 확률",
    "템빨 쿠폰 입력",
    "템빨 쿠폰 번호",
    "템빨 확률형 아이템",
  ],
};
