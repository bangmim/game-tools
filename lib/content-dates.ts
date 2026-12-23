import type { Game } from "@/data/games/types";

/** 페이지 내용을 크게 고칠 때 함께 갱신한다. 사이트맵 lastmod의 기준 날짜(YYYY-MM-DD). */
export const HOME_UPDATED_AT = "2026-12-23";
export const GACHA_GUIDE_UPDATED_AT = "2026-12-23";
export const GAME_PAGES_UPDATED_AT = "2026-11-24";
export const PRIVACY_UPDATED_AT = "2026-10-16";

/** 화면 수정일과 쿠폰 수집일·확인일 중 가장 최근 날짜. */
export function latestCouponUpdate(
  games: Pick<Game, "coupons">[],
  pageUpdatedAt: string,
): string {
  return games
    .flatMap((game) => game.coupons)
    .flatMap((coupon) => [coupon.verifiedAt, coupon.collectedAt])
    .reduce<string>(
      (latest, date) => (date && date > latest ? date : latest),
      pageUpdatedAt,
    );
}
