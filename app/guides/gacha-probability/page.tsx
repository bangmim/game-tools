import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/Disclaimer";
import { JsonLd } from "@/components/JsonLd";
import { GACHA_GUIDE_UPDATED_AT } from "@/lib/content-dates";
import { gacha } from "@/lib/gacha";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const PATH = "/guides/gacha-probability/";
const TITLE = "뽑기 확률 공식·계산법: 1%를 100번 뽑으면 몇 퍼센트일까?";
const DESCRIPTION =
  "뽑기 확률의 누적 계산법과 평균 획득 개수, 50·90·99% 목표 횟수, 천장의 차이를 1% 확률 예시로 설명합니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "뽑기 확률 공식",
    "뽑기 확률 계산법",
    "1퍼센트 100번 확률",
    "가챠 확률 공식",
    "뽑기 기대값",
    "가챠 천장 계산",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "article",
    url: `${SITE_URL}${PATH}`,
  },
};

export default function GachaProbabilityGuide() {
  const onePercent100 = gacha({ ratePercent: 1, tries: 100 });
  const onePercent10 = gacha({ ratePercent: 1, tries: 10 });

  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    datePublished: "2026-12-23",
    dateModified: GACHA_GUIDE_UPDATED_AT,
    inLanguage: "ko-KR",
    mainEntityOfPage: `${SITE_URL}${PATH}`,
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };

  return (
    <>
      <JsonLd data={article} />
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10">
        <nav className="mb-5 text-xs text-[var(--color-ink)]/60">
          <Link href="/" className="hover:text-[var(--color-brand)]">
            ← {SITE_NAME}
          </Link>
        </nav>

        <article>
          <header className="rounded-2xl bg-gradient-to-br from-[var(--color-brand)] to-[#4958db] px-6 py-8 text-white">
            <p className="text-xs font-medium text-[var(--color-accent)]">
              뽑기 확률 기초
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight">{TITLE}</h1>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              게임별 확률 공시를 계산기에 넣기 전에 알아두면 좋은 핵심만
              예시로 정리했습니다.
            </p>
          </header>

          <section className="mt-8 rounded-xl border border-[var(--color-border)] bg-white p-5 text-sm leading-relaxed">
            <h2 className="text-lg font-semibold">1%를 100번 뽑아도 100%가 아닙니다</h2>
            <p className="mt-3">
              매번 당첨 확률이 1%이고 각 시도가 서로 독립이라면, 한 번도
              당첨되지 않을 확률은 <b>0.99를 100번 곱한 값</b>입니다. 따라서
              최소 1번 당첨될 확률은 <b>1 - 0.99¹⁰⁰</b>으로 계산합니다.
            </p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Result label="10회에서 1개 이상" value={`${(onePercent10.atLeastOne * 100).toFixed(2)}%`} />
              <Result label="100회에서 1개 이상" value={`${(onePercent100.atLeastOne * 100).toFixed(2)}%`} />
              <Result label="100회 모두 실패" value={`${(onePercent100.none * 100).toFixed(2)}%`} />
              <Result label="100회의 평균 획득" value={`${onePercent100.expected.toFixed(2)}개`} />
            </dl>
            <p className="mt-4 text-[var(--color-ink)]/75">
              평균이 1개라는 말은 100번 뽑을 때 반드시 1개를 받는다는 뜻이
              아닙니다. 실제 한 번의 결과는 0개일 수도 있고 여러 개일 수도
              있습니다.
            </p>
          </section>

          <section className="mt-6 rounded-xl border border-[var(--color-border)] bg-white p-5 text-sm leading-relaxed">
            <h2 className="text-lg font-semibold">목표 확률까지 필요한 횟수</h2>
            <p className="mt-3">
              1회 확률이 1%일 때 최소 1개를 얻을 가능성이 목표치에 도달하는
              첫 횟수는 다음과 같습니다.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {[0.5, 0.9, 0.99].map((target) => (
                <li key={target} className="rounded-lg bg-[var(--color-bg)] p-3 text-center">
                  <div className="text-xs text-[var(--color-ink)]/60">목표 {target * 100}%</div>
                  <div className="mt-1 text-xl font-bold text-[var(--color-brand)]">
                    {onePercent100.needForTarget(target)}회
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[var(--color-ink)]/75">
              이 횟수는 확정 지급이 아니라 확률상 목표에 도달하는 지점입니다.
              실제 게임에 천장이 있다면 공식 천장 규칙을 따로 확인해야 합니다.
            </p>
          </section>

          <section className="mt-6 rounded-xl border border-[var(--color-border)] bg-white p-5 text-sm leading-relaxed">
            <h2 className="text-lg font-semibold">천장과 확률 계산은 다릅니다</h2>
            <p className="mt-3">
              천장은 정해진 횟수에 도달했을 때 게임 규칙으로 보상을 보장하는
              장치입니다. 반면 누적 확률은 독립 시행을 수학적으로 계산한
              값입니다. 천장 초기화, 이월, 중간 획득 후 재시작 같은 세부 규칙은
              게임마다 다르므로 공식 공지를 확인해야 합니다.
            </p>
          </section>

          <section className="mt-6 rounded-xl border border-[var(--color-border)] bg-white p-5">
            <h2 className="text-lg font-semibold">직접 계산해 보기</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink)]/75">
              게임별 계산기에서 공식 확률을 입력해 횟수별 누적 확률과
              필요 재화를 계산할 수 있습니다.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { href: "/dokkaebi/gacha/", label: "도깨비의 세계 계산기" },
                { href: "/eclipse/gacha/", label: "이클립스 계산기" },
              ].map((calculator) => (
                <Link
                  key={calculator.href}
                  href={calculator.href}
                  className="inline-flex min-h-11 items-center rounded-md bg-[var(--color-brand)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                >
                  {calculator.label} →
                </Link>
              ))}
            </div>
          </section>
        </article>
      </main>
      <Disclaimer />
    </>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[var(--color-bg)] p-3">
      <dt className="text-xs text-[var(--color-ink)]/60">{label}</dt>
      <dd className="mt-1 text-lg font-bold text-[var(--color-brand)]">{value}</dd>
    </div>
  );
}
