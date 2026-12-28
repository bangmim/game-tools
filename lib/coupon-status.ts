import type { Game } from "@/data/games/types";
import { splitCoupons } from "./coupons";

const DAY = 86_400_000;
/** 이 일수보다 오래 확인하지 않은 게임은 「확인 필요」로 표시한다. */
export const STALE_AFTER_DAYS = 14;
const SOON_DAYS = 3;

export type CouponStatus = {
  slug: string;
  name: string;
  active: number;
  endingSoon: number;
  expired: number;
  verifiedAt: string | null;
  daysSinceCheck: number | null;
  needsCheck: boolean;
};

export function couponStatus(games: Game[], now: number): CouponStatus[] {
  return games
    .map((game) => {
      const { active, expired } = splitCoupons(game.coupons, now);
      const verifiedAt = game.coupons.map((c) => c.verifiedAt ?? "").sort().at(-1) || null;
      const daysSinceCheck = verifiedAt
        ? Math.max(0, Math.floor((now - Date.parse(`${verifiedAt}T00:00:00+09:00`)) / DAY))
        : null;
      return {
        slug: game.slug,
        name: game.name,
        active: active.length,
        endingSoon: active.filter((c) => c.expiresAt && Date.parse(c.expiresAt) - now <= SOON_DAYS * DAY).length,
        expired: expired.length,
        verifiedAt,
        daysSinceCheck,
        needsCheck: daysSinceCheck === null || daysSinceCheck > STALE_AFTER_DAYS,
      };
    })
    .sort((a, b) => (b.daysSinceCheck ?? Infinity) - (a.daysSinceCheck ?? Infinity));
}
