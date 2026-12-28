"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AnalyticsAppKey,
  AnalyticsDashboardData,
  ComparedSummary,
  EventMetric,
  NamedMetric,
} from "@/lib/ga4-dashboard";
import { GAMES } from "@/data/games";
import { couponStatus, STALE_AFTER_DAYS } from "@/lib/coupon-status";
import { TidepickPanel, type TidepickData } from "./TidepickPanel";

const STORAGE_KEY = "gameting:analytics-access-token";

const number = new Intl.NumberFormat("ko-KR");
const percent = new Intl.NumberFormat("ko-KR", {
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const ratioPercent = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });

type Period = "sevenDays" | "twentyEightDays";

const APPS: Array<{ key: AnalyticsAppKey; label: string; title: string; siteUrl: string }> = [
  { key: "game-tools", label: "게임팅", title: "게임팅 현황", siteUrl: "https://gameting.netlify.app/" },
  { key: "linkting", label: "링크팅", title: "링크팅 현황", siteUrl: "https://linkting.netlify.app/" },
];

const EVENT_LABELS: Record<string, string> = {
  puzzle_start: "퍼즐 시작",
  puzzle_complete: "퍼즐 완료",
  share_start: "공유 시작",
  share_copy: "공유 문구 복사",
  share_referral: "공유 링크 유입",
  get_app_click: "Play 스토어 이동",
};

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-500">신규</span>;
  const color = value > 0 ? "text-emerald-700" : value < 0 ? "text-rose-700" : "text-slate-500";
  return <span className={color}>이전 기간 대비 {percent.format(value)}%</span>;
}

function MetricCard({
  label,
  value,
  change,
  note,
  suffix,
}: {
  label: string;
  value: number;
  change?: number | null;
  note?: string;
  suffix?: string;
}) {
  return (
    <article className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black tracking-tight text-slate-950">{number.format(value)}{suffix}</p>
      <p className="mt-2 text-xs font-medium">
        {change === undefined ? <span className="text-slate-500">{note}</span> : <Change value={change} />}
      </p>
    </article>
  );
}

function SummaryCards({ summary }: { summary: ComparedSummary }) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="핵심 지표">
      <MetricCard label="활성 사용자" value={summary.current.activeUsers} change={summary.change.activeUsers} />
      <MetricCard label="방문 세션" value={summary.current.sessions} change={summary.change.sessions} />
      <MetricCard label="페이지 조회" value={summary.current.screenPageViews} change={summary.change.screenPageViews} />
      <MetricCard
        label="참여율"
        value={Math.round(summary.current.engagementRate * 100)}
        change={summary.change.engagementRate}
        suffix="%"
      />
    </section>
  );
}

function Ranking({
  title,
  rows,
  mode,
  emptyMessage = "표시할 데이터가 없습니다.",
}: {
  title: string;
  rows: NamedMetric[];
  mode: "views" | "sessions";
  emptyMessage?: string;
}) {
  const maximum = Math.max(1, ...rows.map((row) => (mode === "views" ? row.screenPageViews ?? 0 : row.sessions)));

  return (
    <section className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
      <h2 className="text-lg font-black text-slate-950">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">최근 28일 · 최대 10개</p>
      <div className="mt-5 space-y-4">
        {rows.length === 0 && <p className="py-8 text-center text-sm font-semibold text-slate-500">{emptyMessage}</p>}
        {rows.map((row) => {
          const value = mode === "views" ? row.screenPageViews ?? 0 : row.sessions;
          return (
            <div key={row.name}>
              <div className="flex items-start justify-between gap-4 text-sm">
                <span className="min-w-0 truncate font-semibold text-slate-700" title={row.name}>{row.name}</span>
                <span className="shrink-0 font-black text-slate-950">{number.format(value)}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${Math.max(2, (value / maximum) * 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SearchAcquisition({ data }: { data: AnalyticsDashboardData["organicSearch"] }) {
  const hasSearchTraffic = data.sessions > 0;
  return (
    <section className={`rounded-3xl border p-5 shadow-sm xl:col-span-2 ${hasSearchTraffic ? "border-emerald-200 bg-emerald-50/90" : "border-amber-200 bg-amber-50/90"}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-black tracking-wide text-slate-500">최근 28일 · 자연 검색만 별도 집계</p>
          <h2 className="mt-1 text-lg font-black text-slate-950">Google·Naver 검색 유입</h2>
          <p className="mt-2 text-sm font-semibold text-slate-700">
            {hasSearchTraffic
              ? `검색 결과에서 ${number.format(data.sessions)}회 방문했습니다.`
              : "검색 유입이 숨겨진 것이 아니라 GA4 집계가 0회입니다."}
          </p>
        </div>
        <div className="flex gap-3">
          <div className="min-w-24 rounded-2xl bg-white/80 p-3 text-center">
            <p className="text-xs font-bold text-slate-500">활성 사용자</p>
            <strong className="mt-1 block text-2xl font-black text-slate-950">{number.format(data.activeUsers)}</strong>
          </div>
          <div className="min-w-24 rounded-2xl bg-white/80 p-3 text-center">
            <p className="text-xs font-bold text-slate-500">검색 세션</p>
            <strong className="mt-1 block text-2xl font-black text-slate-950">{number.format(data.sessions)}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

function Trend({ data }: { data: AnalyticsDashboardData["trend"] }) {
  const maximum = Math.max(1, ...data.map((point) => point.screenPageViews));
  return (
    <section className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur xl:col-span-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-950">28일 조회 추이</h2>
          <p className="mt-1 text-xs text-slate-500">날짜별 페이지 조회수</p>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">최고 {number.format(maximum)}회</span>
      </div>
      <div className="mt-6 flex h-48 items-end gap-1" aria-label="날짜별 페이지 조회 막대그래프">
        {data.map((point) => (
          <div key={point.date} className="group relative flex h-full min-w-0 flex-1 items-end">
            <div
              className="w-full rounded-t-sm bg-indigo-500 transition-colors group-hover:bg-indigo-700"
              style={{ height: `${Math.max(2, (point.screenPageViews / maximum) * 100)}%` }}
              title={`${point.date}: 조회 ${point.screenPageViews}회`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400">
        <span>{data[0]?.date || "-"}</span>
        <span>{data.at(-1)?.date || "-"}</span>
      </div>
    </section>
  );
}

function EventRanking({ rows }: { rows: EventMetric[] }) {
  const maximum = Math.max(1, ...rows.map((row) => row.eventCount));
  const count = (name: string) => rows.find((row) => row.name === name)?.eventCount ?? 0;
  const starts = count("puzzle_start");
  const completions = count("puzzle_complete");
  const shareStarts = count("share_start");
  const completionRate = starts > 0 ? Math.min(100, (completions / starts) * 100) : 0;
  const shareRate = completions > 0 ? Math.min(100, (shareStarts / completions) * 100) : 0;
  return (
    <section className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur xl:col-span-2">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-950">링크팅 주요 행동</h2>
          <p className="mt-1 text-xs text-slate-500">최근 28일 · 퍼즐·공유·앱 이동</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-center">
            <p className="text-xs font-bold text-emerald-800">퍼즐 완료율</p>
            <strong className="mt-1 block text-xl font-black text-emerald-950">{ratioPercent.format(completionRate)}%</strong>
          </div>
          <div className="rounded-2xl bg-amber-50 px-4 py-3 text-center">
            <p className="text-xs font-bold text-amber-800">완료 후 공유</p>
            <strong className="mt-1 block text-xl font-black text-amber-950">{ratioPercent.format(shareRate)}%</strong>
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.length === 0 && (
          <p className="py-8 text-center text-sm font-semibold text-slate-500 sm:col-span-2 xl:col-span-3">
            최근 28일에 수집된 퍼즐·공유 이벤트가 없습니다.
          </p>
        )}
        {rows.map((row) => (
          <div key={row.name} className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm font-bold text-slate-700">{EVENT_LABELS[row.name] ?? row.name}</p>
            <strong className="mt-2 block text-2xl font-black text-slate-950">{number.format(row.eventCount)}</strong>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
              <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.max(3, (row.eventCount / maximum) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const SITE_ACTIONS = [
  { name: "coupon_copy", label: "쿠폰 복사" },
  { name: "coupon_page_open", label: "공식 쿠폰 입력 페이지 이동" },
  { name: "calculator_use", label: "계산기 사용" },
];

function SiteActions({ rows }: { rows: EventMetric[] }) {
  return (
    <section className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur xl:col-span-2">
      <h2 className="text-lg font-black text-slate-950">페이지 안 행동</h2>
      <p className="mt-1 text-xs text-slate-500">최근 28일 · 이 기능을 배포한 날부터 셉니다</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {SITE_ACTIONS.map(({ name, label }) => (
          <div key={name} className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm font-bold text-slate-700">{label}</p>
            <strong className="mt-2 block text-2xl font-black text-slate-950">{number.format(rows.find((row) => row.name === name)?.eventCount ?? 0)}회</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function CouponCheck({ now }: { now: number }) {
  const rows = couponStatus(GAMES, now);
  const needed = rows.filter((row) => row.needsCheck).length;
  return (
    <section className="rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur xl:col-span-2">
      <h2 className="text-lg font-black text-slate-950">쿠폰 점검 상태</h2>
      <p className="mt-1 text-xs text-slate-500">
        {needed > 0 ? `${needed}개 게임을 확인할 때가 됐습니다` : "모두 최근에 확인했습니다"} · {STALE_AFTER_DAYS}일 넘게 확인하지 않으면 표시
      </p>
      <ul className="mt-4 divide-y divide-slate-200">
        {rows.map((row) => (
          <li key={row.slug} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <span className="font-bold text-slate-900">{row.name}</span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span className={row.active === 0 ? "font-black text-rose-700" : "font-black text-slate-950"}>사용 가능 {row.active}개</span>
              {row.endingSoon > 0 && <span className="font-bold text-amber-800">3일 안에 끝남 {row.endingSoon}개</span>}
              <span>만료 {row.expired}개</span>
              <span className={row.needsCheck ? "font-bold text-rose-700" : ""}>
                {row.verifiedAt ? `최종 확인 ${row.verifiedAt} (${row.daysSinceCheck === 0 ? "오늘" : `${row.daysSinceCheck}일 전`})` : "확인 기록 없음"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AnalyticsDashboard() {
  const [accessToken, setAccessToken] = useState("");
  const [data, setData] = useState<AnalyticsDashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<Period>("twentyEightDays");
  const [selectedApp, setSelectedApp] = useState<AnalyticsAppKey>("game-tools");
  // 물때맛집은 GA4 가 아니라 앱 서버의 관리 API 에서 온다. 대시보드를 열 때 한 번 받아 두고 새로고침 때만 다시 받는다.
  const [showTidepick, setShowTidepick] = useState(false);
  const [tidepick, setTidepick] = useState<TidepickData | null>(null);
  const [tidepickError, setTidepickError] = useState("");
  const [tidepickLoading, setTidepickLoading] = useState(false);

  const callTidepick = useCallback(async (token: string, body: unknown) => {
    const response = await fetch("/api/tidepick-dashboard", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) throw new Error("물때맛집 대시보드 API가 아직 배포되지 않았습니다.");
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(payload.error || "물때맛집 데이터를 불러오지 못했습니다.");
    return payload;
  }, []);

  const loadTidepick = useCallback(
    async (token: string) => {
      setTidepickLoading(true);
      setTidepickError("");
      try {
        setTidepick((await callTidepick(token, { action: "load" })) as TidepickData);
      } catch (reason) {
        setTidepickError(reason instanceof Error ? reason.message : "물때맛집 데이터를 불러오지 못했습니다.");
      } finally {
        setTidepickLoading(false);
      }
    },
    [callTidepick],
  );

  const changeInquiry = async (id: number, status: "done" | "contracted") => {
    try {
      await callTidepick(accessToken, { action: "inquiry", id, status });
      setTidepick((current) =>
        current
          ? {
              summary: { ...current.summary, newInquiries: Math.max(0, current.summary.newInquiries - 1) },
              inquiries: current.inquiries.filter((q) => q.id !== id),
            }
          : current,
      );
    } catch (reason) {
      setTidepickError(reason instanceof Error ? reason.message : "문의 상태를 바꾸지 못했습니다.");
    }
  };

  const load = useCallback(async (token: string, app: AnalyticsAppKey) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ga4-dashboard", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ app }),
      });
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          window.location.hostname === "localhost"
            ? "로컬 정적 미리보기에서는 GA4 API가 실행되지 않습니다. Netlify Function 연결 후 확인해 주세요."
            : "대시보드 API가 아직 배포되지 않았습니다.",
        );
      }
      const payload = (await response.json()) as AnalyticsDashboardData & { error?: string };
      if (!response.ok) throw new Error(payload.error || "데이터를 불러오지 못했습니다.");
      sessionStorage.setItem(STORAGE_KEY, token);
      setData(payload);
      setSelectedApp(app);
      setShowTidepick(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "데이터를 불러오지 못했습니다.");
      if (reason instanceof Error && reason.message.includes("암호")) sessionStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  // 대시보드가 열린 직후 한 번만 받는다(탭 배지의 새 문의 수에 쓰려고).
  const tidepickRequested = useRef(false);
  useEffect(() => {
    if (!data || tidepickRequested.current) return;
    tidepickRequested.current = true;
    queueMicrotask(() => void loadTidepick(accessToken));
  }, [data, accessToken, loadTidepick]);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      queueMicrotask(() => {
        setAccessToken(saved);
        void load(saved, "game-tools");
      });
    }
  }, [load]);

  const generatedAt = useMemo(
    () => data ? new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" }).format(new Date(data.generatedAt)) : "",
    [data],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (accessToken.trim()) void load(accessToken.trim(), selectedApp);
  };

  const logout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAccessToken("");
    setData(null);
    setError("");
    setTidepick(null);
    setShowTidepick(false);
    tidepickRequested.current = false;
  };

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_#c7d2fe,_transparent_40%),radial-gradient(circle_at_bottom_right,_#fde68a,_transparent_34%)] px-5 py-10">
        <section className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/90 p-7 shadow-xl backdrop-blur">
          <span className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-black tracking-wide text-indigo-700">OWNER ONLY</span>
          <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-950">GA4 운영 대시보드</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">방문자, 조회수와 유입 경로를 한 화면에서 확인합니다. Netlify에 등록한 접근 암호를 입력해 주세요.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm font-bold text-slate-700" htmlFor="dashboard-token">접근 암호</label>
            <input
              id="dashboard-token"
              type="password"
              autoComplete="current-password"
              value={accessToken}
              onChange={(event) => setAccessToken(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-950 outline-none ring-indigo-500 transition focus:ring-2"
              placeholder="접근 암호 입력"
              required
            />
            {error && <p role="alert" className="rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
            <button disabled={loading} className="w-full rounded-2xl bg-indigo-600 px-5 py-3 font-black text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
              {loading ? "GA4 불러오는 중…" : "대시보드 열기"}
            </button>
          </form>
          <p className="mt-5 text-xs leading-5 text-slate-400">암호는 이 브라우저 탭의 세션 저장소에만 보관되며 GA4 서비스 계정 키는 서버 밖으로 전송되지 않습니다.</p>
        </section>
      </main>
    );
  }

  const selectedSummary = data[period];
  const selectedAppInfo = APPS.find((app) => app.key === selectedApp) ?? APPS[0];
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#c7d2fe,_transparent_35%),radial-gradient(circle_at_top_right,_#fde68a,_transparent_28%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-5 rounded-[2rem] border border-white/70 bg-slate-950 p-6 text-white shadow-xl sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-black tracking-[0.16em] text-indigo-300">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE ANALYTICS
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              {showTidepick ? "물때맛집 현황" : selectedAppInfo.title}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {showTidepick ? "앱 서버 사용 통계 · 어제까지 집계" : `마지막 갱신 ${generatedAt}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!showTidepick && (
            <a
              href={selectedAppInfo.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${selectedAppInfo.label} 사이트 열기 (새 탭)`}
              className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-black text-white hover:bg-indigo-600"
            >
              사이트 바로가기 <span aria-hidden="true">↗</span>
            </a>
            )}
            {showTidepick ? (
              <button onClick={() => void loadTidepick(accessToken)} disabled={tidepickLoading} className="rounded-xl bg-white px-4 py-2 text-sm font-black text-slate-950 disabled:opacity-50">{tidepickLoading ? "갱신 중…" : "새로고침"}</button>
            ) : (
            <button onClick={() => void load(accessToken, selectedApp)} disabled={loading} className="rounded-xl bg-white px-4 py-2 text-sm font-black text-slate-950 disabled:opacity-50">{loading ? "갱신 중…" : "새로고침"}</button>
            )}
            <button onClick={logout} className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-300">잠그기</button>
          </div>
        </header>

        <nav className="mt-5 inline-flex rounded-2xl bg-slate-950 p-1 shadow-sm" aria-label="분석할 앱 선택">
          {APPS.map((app) => (
            <button
              key={app.key}
              type="button"
              disabled={loading}
              onClick={() => void load(accessToken, app.key)}
              className={`rounded-xl px-5 py-2.5 text-sm font-black transition disabled:cursor-wait disabled:opacity-60 ${!showTidepick && selectedApp === app.key ? "bg-white text-slate-950" : "text-slate-400 hover:text-white"}`}
            >
              {app.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowTidepick(true)}
            className={`rounded-xl px-5 py-2.5 text-sm font-black transition ${showTidepick ? "bg-white text-slate-950" : "text-slate-400 hover:text-white"}`}
          >
            물때맛집
            {tidepick && tidepick.summary.newInquiries > 0 && (
              <span className="ml-2 rounded-full bg-rose-500 px-2 py-0.5 text-xs text-white">새 문의 {tidepick.summary.newInquiries}건</span>
            )}
          </button>
        </nav>

        {showTidepick && (
          <>
            {tidepickError && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{tidepickError}</p>}
            {!tidepick && !tidepickError && <p className="mt-6 text-sm font-semibold text-slate-500">물때맛집 데이터를 불러오는 중…</p>}
            {tidepick && <TidepickPanel data={tidepick} onStatus={changeInquiry} />}
          </>
        )}

        {!showTidepick && (
        <>

        {error && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}

        <section className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="inline-flex w-fit rounded-2xl bg-white/80 p-1 shadow-sm">
            {(["sevenDays", "twentyEightDays"] as const).map((value) => (
              <button key={value} onClick={() => setPeriod(value)} className={`rounded-xl px-4 py-2 text-sm font-black transition ${period === value ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-950"}`}>
                {value === "sevenDays" ? "최근 7일" : "최근 28일"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800 shadow-sm">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
            <span className="text-sm font-bold">최근 30분 활성 사용자</span>
            <strong className="text-xl font-black">{number.format(data.realtimeActiveUsers)}</strong>
          </div>
        </section>

        <div className="mt-4"><SummaryCards summary={selectedSummary} /></div>

        <section className="mt-4 grid gap-4 xl:grid-cols-2">
          <SearchAcquisition data={data.organicSearch} />
          {selectedApp === "game-tools" && <SiteActions rows={data.topEvents} />}
          {selectedApp === "game-tools" && <CouponCheck now={Date.parse(data.generatedAt)} />}
          <Trend data={data.trend} />
          <Ranking title="인기 페이지" rows={data.topPages} mode="views" />
          <Ranking title="유입 경로" rows={data.sources} mode="sessions" />
          <Ranking
            title="검색엔진별 자연 유입"
            rows={data.organicSearch.sources}
            mode="sessions"
            emptyMessage="최근 28일 Google·Naver 등 자연 검색 유입이 0회입니다."
          />
          {selectedApp === "linkting" && <EventRanking rows={data.topEvents} />}
        </section>
        </>
        )}

        <footer className="py-8 text-center text-xs text-slate-500">GA4 집계에는 최대 24~48시간의 처리 지연이 있을 수 있습니다. 실시간 수치는 최근 30분 기준입니다.</footer>
      </div>
    </main>
  );
}

