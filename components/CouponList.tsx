"use client";

import { useEffect, useState } from "react";
import { splitCoupons, formatExpiry, isNewCoupon } from "@/lib/coupons";
import { CopyButton } from "./CopyButton";
import type { Coupon } from "@/data/games/types";

function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.5 2.5h4v4" />
      <path d="M13.5 2.5 7 9" />
      <path d="M12 9.5v3A1 1 0 0 1 11 13.5H3.5A1 1 0 0 1 2.5 12.5V5A1 1 0 0 1 3.5 4h3" />
    </svg>
  );
}

type Props = {
  coupons: Coupon[];
  couponUrl: string | null;
};

export function CouponList({ coupons, couponUrl }: Props) {
  // The initial render is identical on the server and browser. Refresh after hydration,
  // on tab return, and every minute so a static deployment can expire coupons.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  if (coupons.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-white p-6 text-center text-sm text-[var(--color-ink)]/60">
        <p>아직 수집된 쿠폰이 없습니다.</p>
        {couponUrl && (
          <a
            href={couponUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border-2 border-[var(--color-brand)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-brand)] transition hover:bg-[var(--color-brand)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] sm:w-auto"
          >
            공식 쿠폰 입력 페이지로 이동
            <ExternalLinkIcon />
          </a>
        )}
      </div>
    );
  }

  const { active, expired } = splitCoupons(coupons, now ?? 0);

  return (
    <div className="space-y-6">
      {couponUrl && (
        <a
          href={couponUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] sm:w-auto"
        >
          공식 쿠폰 입력 페이지
          <ExternalLinkIcon />
        </a>
      )}

      <ul className="space-y-3">
        {active.map((c) => {
          const left = c.expiresAt && now !== null
            ? Math.ceil((Date.parse(c.expiresAt) - now) / 86_400_000) : null;
          const urgent = left !== null && left <= 3;
          const isNew = now !== null && isNewCoupon(c, now);
          return (
            <li
              key={c.code}
              className="rounded-xl border border-[var(--color-border)] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <code className="break-all rounded bg-[var(--color-bg)] px-2 py-1 font-mono text-sm">
                    {c.code}
                  </code>
                  {isNew && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
                      <span className="sr-only">새로 추가된 쿠폰 </span>NEW
                    </span>
                  )}
                </div>
                {c.expiresAt && now === null ? <span className="text-xs text-[var(--color-ink)]/60">기한 확인 중</span> : <CopyButton code={c.code} />}
              </div>
              <div className="mt-2 text-sm">{c.reward}</div>
              {c.expiresAt && (
                <div
                  className={
                    urgent
                      ? "mt-1 text-xs font-semibold text-red-600"
                      : "mt-1 text-xs text-[var(--color-ink)]/60"
                  }
                >
                  {formatExpiry(c.expiresAt)}까지{urgent ? ` · 마감 ${left}일 남음` : ""}
                </div>
              )}
              {!c.expiresAt && (
                <div className="mt-1 text-xs text-[var(--color-ink)]/60">
                  {c.unlimited ? "기간 제한 없음 (공식 확인)" : "기한 미확인 · 공식 공지 확인 필요"}
                </div>
              )}
              {isNew && <p className="mt-1 text-xs text-[var(--color-ink)]/70">추가일 {c.collectedAt}</p>}
              {c.verifiedAt && <p className="mt-1 text-xs text-[var(--color-ink)]/60">최종 확인: {c.verifiedAt}</p>}
              {c.sourceUrl && (
                <div className="mt-2 text-xs">
                  <a
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--color-brand)]/80 underline-offset-2 hover:underline"
                  >
                    공식 출처 ↗
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {expired.length > 0 && (
        <details className="rounded-xl border border-[var(--color-border)] bg-white p-4">
          <summary className="cursor-pointer text-sm text-[var(--color-ink)]/60">
            만료된 쿠폰 {expired.length}개
          </summary>
          <ul className="mt-3 space-y-2">
            {expired.map((c) => (
              <li key={c.code} className="text-sm text-[var(--color-ink)]/50">
                <code className="font-mono">{c.code}</code> — {c.reward} (만료)
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
