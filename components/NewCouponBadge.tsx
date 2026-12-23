"use client";

import { useEffect, useState } from "react";
import type { Coupon } from "@/data/games/types";
import { isNewCoupon } from "@/lib/coupons";

export function NewCouponBadge({ coupons }: { coupons: Coupon[] }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  if (now === null) return null;

  const count = coupons.filter((coupon) => isNewCoupon(coupon, now)).length;
  if (count === 0) return null;

  return (
    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
      새 쿠폰 {count}개
    </span>
  );
}
