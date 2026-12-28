"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

/** 공식 쿠폰 입력 페이지로 가는 링크. 누른 횟수만 집계한다. */
export function CouponPageLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => trackEvent("coupon_page_open")}
    >
      {children}
    </a>
  );
}
