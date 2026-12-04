"use client";

import { useState } from "react";

// 물때맛집 서버 /admin/summary 의 응답 모양(필요한 칸만).
export type TidepickSummary = {
  today: string;
  active: { yesterday: number; last7Days: number; last30Days: number };
  newInquiries: number;
  daily: Array<{ day: string } & Record<string, number | string>>;
  seas: Array<{ sea: string; installs: number }>;
  versions: Array<{ version: string; installs: number }>;
  retention: Array<{ cohort: string; size: number; d1: number; d7: number; d30: number }>;
  jobs: Array<{ job: string; startedAt: string; ok: boolean; error?: string | null }>;
};

export type TidepickInquiry = {
  id: number;
  type: "ad" | "bug" | "delete" | "other";
  status: "new" | "done" | "contracted";
  company: string | null;
  name: string | null;
  contact: string | null;
  region: string | null;
  adFormat: string | null;
  budget: string | null;
  period: string | null;
  message: string;
  appVersion: string | null;
  createdAt: string;
};

export type TidepickData = { summary: TidepickSummary; inquiries: TidepickInquiry[] };

const number = new Intl.NumberFormat("ko-KR");
const SEAS = ["서해", "남해", "동해", "제주"];
const TYPE_LABEL: Record<TidepickInquiry["type"], string> = {
  ad: "광고·제휴",
  bug: "오류·불편",
  delete: "계정 삭제",
  other: "기타",
};
const EVENT_LABELS: Record<string, string> = {
  app_open: "앱 열기",
  tide_view: "물때 보기",
  record_save: "기록 저장",
  points_map: "포인트 지도",
  stats_open: "통계",
  photo_attach: "사진 첨부",
  backup: "백업",
  guide_open: "사용 가이드",
};
const JOB_LABELS: Record<string, string> = {
  "daily-count": "기록 수 세기",
  "metrics-rollup": "통계 합계",
  "retention-cleanup": "보관 기간 지난 자료 지우기",
};

const card = "rounded-3xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur";
const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" }).format(
    new Date(iso),
  );
const rate = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "-");

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <article className={card}>
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black tracking-tight text-slate-950">{number.format(value)}</p>
      <p className="mt-2 text-xs font-medium text-slate-500">{note}</p>
    </article>
  );
}

function Bars({ title, rows }: { title: string; rows: Array<{ name: string; value: number }> }) {
  const maximum = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className={card}>
      <h2 className="text-lg font-black text-slate-950">{title}</h2>
      <div className="mt-5 space-y-4">
        {rows.length === 0 && <p className="py-6 text-center text-sm font-semibold text-slate-500">아직 받은 통계가 없습니다.</p>}
        {rows.map((row) => (
          <div key={row.name}>
            <div className="flex items-start justify-between gap-4 text-sm">
              <span className="min-w-0 truncate font-semibold text-slate-700">{row.name}</span>
              <span className="shrink-0 font-black text-slate-950">{number.format(row.value)}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-sky-100">
              <div className="h-full rounded-full bg-sky-600" style={{ width: `${Math.max(2, (row.value / maximum) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActiveTrend({ daily }: { daily: TidepickSummary["daily"] }) {
  const points = daily.map((d) => ({ day: d.day, active: Number(d.active ?? 0) }));
  const maximum = Math.max(1, ...points.map((p) => p.active));
  return (
    <section className={`${card} xl:col-span-2`}>
      <h2 className="text-lg font-black text-slate-950">30일 활성 설치 추이</h2>
      <p className="mt-1 text-xs text-slate-500">날짜별로 앱을 한 번 이상 연 설치 수(한국 날짜, 어제까지)</p>
      <div className="mt-6 flex h-40 items-end gap-1" aria-label="날짜별 활성 설치 막대그래프">
        {points.length === 0 && <p className="m-auto text-sm font-semibold text-slate-500">아직 받은 통계가 없습니다.</p>}
        {points.map((p) => (
          <div key={p.day} className="flex h-full min-w-0 flex-1 items-end">
            <div
              className="w-full rounded-t-sm bg-sky-500"
              style={{ height: `${Math.max(2, (p.active / maximum) * 100)}%` }}
              title={`${p.day}: ${p.active}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400">
        <span>{points[0]?.day ?? "-"}</span>
        <span>{points.at(-1)?.day ?? "-"}</span>
      </div>
    </section>
  );
}

// 최근 30일 기능별 합계(날짜별 event:* 값을 더한다).
export function sumEvents(daily: TidepickSummary["daily"]) {
  const totals = new Map<string, number>();
  for (const day of daily) {
    for (const [key, value] of Object.entries(day)) {
      if (!key.startsWith("event:") || typeof value !== "number") continue;
      const name = key.slice("event:".length);
      totals.set(name, (totals.get(name) ?? 0) + value);
    }
  }
  return [...totals]
    .map(([name, value]) => ({ name: EVENT_LABELS[name] ?? name, value }))
    .sort((a, b) => b.value - a.value);
}

function Inquiries({
  rows,
  busyId,
  onStatus,
}: {
  rows: TidepickInquiry[];
  busyId: number | null;
  onStatus: (id: number, status: "done" | "contracted") => void;
}) {
  return (
    <section className={`${card} xl:col-span-2`}>
      <h2 className="text-lg font-black text-slate-950">처리 전 문의</h2>
      <p className="mt-1 text-xs text-slate-500">
        처리 완료로 바꾸면 광고 5일 · 오류·기타 90일 · 계정 삭제 30일 뒤 서버에서 자동으로 지워집니다. 계약 중인 광고는 지우지 않습니다.
      </p>
      <div className="mt-5 space-y-3">
        {rows.length === 0 && <p className="py-6 text-center text-sm font-semibold text-slate-500">처리 전 문의가 없습니다.</p>}
        {rows.map((q) => (
          <article key={q.id} className="rounded-2xl bg-sky-50 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-sky-600 px-2.5 py-1 text-white">{TYPE_LABEL[q.type]}</span>
              <span className="text-slate-500">#{q.id} · {dateTime(q.createdAt)}</span>
              {q.appVersion && <span className="text-slate-500">앱 {q.appVersion}</span>}
            </div>
            {q.type === "ad" && (
              <p className="mt-2 text-sm font-semibold text-slate-700">
                {[q.company, q.name, q.region, q.adFormat, q.budget, q.period].filter(Boolean).join(" · ")}
              </p>
            )}
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-900">{q.message || "(내용 없음)"}</p>
            <p className="mt-2 select-all break-all text-sm font-bold text-slate-700">연락처: {q.contact ?? "(없음)"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyId === q.id}
                onClick={() => onStatus(q.id, "done")}
                className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-black text-white disabled:opacity-50"
              >
                처리 완료
              </button>
              {q.type === "ad" && (
                <button
                  type="button"
                  disabled={busyId === q.id}
                  onClick={() => onStatus(q.id, "contracted")}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-black text-slate-700 disabled:opacity-50"
                >
                  계약 중
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function TidepickPanel({
  data,
  onStatus,
}: {
  data: TidepickData;
  onStatus: (id: number, status: "done" | "contracted") => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const { summary } = data;
  const seaRows = SEAS.map((sea) => ({
    name: sea,
    value: summary.seas.find((row) => row.sea === sea)?.installs ?? 0,
  }));
  const versionRows = summary.versions.map((row) => ({ name: row.version, value: row.installs }));
  const failedJobs = summary.jobs.filter((job) => !job.ok);
  const change = async (id: number, status: "done" | "contracted") => {
    setBusyId(id);
    try {
      await onStatus(id, status);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="물때맛집 핵심 지표">
        <Stat label="어제 활성 설치" value={summary.active.yesterday} note="어제 앱을 연 설치 수" />
        <Stat label="최근 7일 활성" value={summary.active.last7Days} note="겹치는 설치는 한 번만" />
        <Stat label="최근 30일 활성" value={summary.active.last30Days} note="겹치는 설치는 한 번만" />
        <Stat label="새 문의" value={summary.newInquiries} note="처리 전 문의 수" />
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <ActiveTrend daily={summary.daily} />
        <Bars title="기능별 사용 횟수 (30일)" rows={sumEvents(summary.daily)} />
        <Bars title="기본 바다 해역 (30일, 설치 수)" rows={seaRows} />
        <Bars title="앱 버전 (7일, 설치 수)" rows={versionRows} />
        <section className={card}>
          <h2 className="text-lg font-black text-slate-950">다시 찾은 비율</h2>
          <p className="mt-1 text-xs text-slate-500">처음 연 날 기준, 1·7·30일 뒤에 다시 연 설치 비율</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-1 pr-3">처음 연 날</th>
                  <th className="py-1 pr-3">설치</th>
                  <th className="py-1 pr-3">1일</th>
                  <th className="py-1 pr-3">7일</th>
                  <th className="py-1">30일</th>
                </tr>
              </thead>
              <tbody className="font-semibold text-slate-800">
                {summary.retention.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">아직 받은 통계가 없습니다.</td>
                  </tr>
                )}
                {summary.retention.slice(-14).map((row) => (
                  <tr key={row.cohort} className="border-t border-slate-100">
                    <td className="py-1 pr-3">{row.cohort}</td>
                    <td className="py-1 pr-3">{number.format(row.size)}</td>
                    <td className="py-1 pr-3">{rate(row.d1, row.size)}</td>
                    <td className="py-1 pr-3">{rate(row.d7, row.size)}</td>
                    <td className="py-1">{rate(row.d30, row.size)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <Inquiries rows={data.inquiries} busyId={busyId} onStatus={(id, status) => void change(id, status)} />
        <section className={`${card} xl:col-span-2`}>
          <h2 className="text-lg font-black text-slate-950">서버 예약 작업</h2>
          <p className="mt-1 text-xs text-slate-500">매일 새벽 3시(한국 시각)에 도는 작업의 최근 결과</p>
          {failedJobs.length > 0 && (
            <p role="alert" className="mt-3 rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              실패한 작업 {failedJobs.length}건이 있습니다.
            </p>
          )}
          <ul className="mt-4 space-y-2 text-sm">
            {summary.jobs.length === 0 && <li className="text-slate-500">아직 기록이 없습니다.</li>}
            {summary.jobs.map((job, index) => (
              <li key={`${job.job}-${job.startedAt}-${index}`} className="flex flex-wrap gap-2">
                <span className={job.ok ? "font-black text-emerald-700" : "font-black text-rose-700"}>{job.ok ? "성공" : "실패"}</span>
                <span className="font-semibold text-slate-800">{JOB_LABELS[job.job] ?? job.job}</span>
                <span className="text-slate-500">{dateTime(job.startedAt)}</span>
                {job.error && <span className="break-all text-rose-700">{job.error}</span>}
              </li>
            ))}
          </ul>
        </section>
      </section>
    </>
  );
}
