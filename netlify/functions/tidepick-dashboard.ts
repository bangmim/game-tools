// 물때맛집(TidePick) 운영 현황. 서버(Cloudflare Workers)의 관리 API 를 이 함수가 대신 부른다 —
// 관리 비밀값(TIDEPICK_ADMIN_TOKEN)이 브라우저로 나가지 않게 하려고.
//   { action: "load" }                      → 사용 통계 요약 + 처리 전 문의 목록
//   { action: "inquiry", id, status }       → 문의 처리 상태 바꾸기(new · done · contracted)
// 접근 암호는 GA4 대시보드와 같은 GA4_DASHBOARD_ACCESS_TOKEN 을 쓴다.
import { hasValidAccessToken } from "./ga4-dashboard";

const DEFAULT_API = "https://tidepick-api.tingo-apps.workers.dev";
const STATUSES = ["new", "done", "contracted"] as const;
type InquiryStatus = (typeof STATUSES)[number];

export type TidepickRequest = { action: "load" } | { action: "inquiry"; id: number; status: InquiryStatus };

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function parseTidepickRequest(body: unknown): TidepickRequest | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  if (value.action === "load") return { action: "load" };
  if (
    value.action === "inquiry" &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    (STATUSES as readonly unknown[]).includes(value.status)
  ) {
    return { action: "inquiry", id: value.id, status: value.status as InquiryStatus };
  }
  return null;
}

async function callApi(base: string, token: string, path: string, init: RequestInit = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
  });
  if (!response.ok) throw new Error(`TidePick admin API ${path} failed (${response.status})`);
  return (await response.json()) as unknown;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const accessToken = process.env.GA4_DASHBOARD_ACCESS_TOKEN?.trim();
  const adminToken = process.env.TIDEPICK_ADMIN_TOKEN?.trim();
  if (!accessToken || !adminToken) {
    console.error("TidePick dashboard configuration error: missing GA4_DASHBOARD_ACCESS_TOKEN or TIDEPICK_ADMIN_TOKEN");
    return json({ error: "대시보드 서버 설정이 완료되지 않았습니다." }, 503);
  }
  if (!hasValidAccessToken(request, accessToken)) {
    return json({ error: "접근 암호가 올바르지 않습니다." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const action = parseTidepickRequest(body);
  if (!action) return json({ error: "잘못된 요청입니다." }, 400);

  const base = (process.env.TIDEPICK_API_URL?.trim() || DEFAULT_API).replace(/\/+$/, "");
  try {
    if (action.action === "inquiry") {
      return json(
        await callApi(base, adminToken, `/admin/inquiries/${action.id}`, {
          method: "POST",
          body: JSON.stringify({ status: action.status }),
        }),
      );
    }
    const [summary, inquiries] = await Promise.all([
      callApi(base, adminToken, "/admin/summary"),
      callApi(base, adminToken, "/admin/inquiries?status=new"),
    ]);
    return json({ summary, inquiries: (inquiries as { items?: unknown[] }).items ?? [] });
  } catch (error) {
    console.error("TidePick dashboard request failed", error);
    return json({ error: "물때맛집 서버에서 데이터를 불러오지 못했습니다. 관리 비밀값과 서버 배포를 확인해 주세요." }, 502);
  }
}
