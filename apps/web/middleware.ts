import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { ADMIN_COOKIE, INTERNAL_COOKIE, INTERNAL_COOKIE_MAX_AGE, verifySession } from "@/lib/admin-session";
import { visitorIpFrom } from "@/lib/client-ip";
import { recordInstall } from "@/lib/installs";

// /r/<name>.json 是靜態輸出，route 本身不會執行，所以在這裡計數。
// 不等待寫入完成，Redis 慢或失敗都不影響安裝。
// （定價頁瀏覽不在這裡計：middleware 看不到 Next 的 prefetch 標頭，會把預先載入也算進去，改由頁面上的 beacon 回報。）
const NOT_BLOCKS = new Set(["registry", "sunui-skill"]);

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // 登入過 /admin 的瀏覽器掛上 sunui_internal，之後這個瀏覽器的造訪、瀏覽、點結帳都不計入統計。
  if (pathname.startsWith("/admin")) {
    const response = NextResponse.next();
    // 和 lib/admin.ts 的 adminToken() 同一個規則（那個檔案用 next/headers，middleware 不能匯入）
    const token = process.env.SUNUI_ADMIN_TOKEN?.trim();
    const validToken = token && token.length >= 16 ? token : undefined;
    if (!request.cookies.has(INTERNAL_COOKIE) && (await verifySession(request.cookies.get(ADMIN_COOKIE)?.value, validToken))) {
      response.cookies.set(INTERNAL_COOKIE, "1", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: INTERNAL_COOKIE_MAX_AGE,
      });
    }
    return response;
  }

  const match = pathname.match(/^\/r\/([a-z0-9-]+)\.json$/);
  const name = match?.[1];
  if (name && !NOT_BLOCKS.has(name)) {
    event.waitUntil(recordInstall(name, request.headers.get("user-agent"), visitorIpFrom(request.headers)).catch(() => {}));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/r/:name*", "/admin/:path*"],
};
