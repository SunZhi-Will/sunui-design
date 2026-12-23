// 交易信：買家的授權碼信、給作者的新訂單通知。用 Resend，失敗不拋出（完成頁一樣看得到授權碼）。
// 寄件人 RESEND_FROM；沒驗證網域時預設 onboarding@resend.dev，那個地址只能寄給 Resend 帳號本人，
// 所以在 synvize.com 驗證完成前，買家收不到授權碼信，只有作者收得到通知。

import { orderAmountLabel, type Fulfilled, type License, type Order } from "./orders";
import { isBuyoutWithUpdates, isSubscription, isUpdatePlan, planUsd, prices, pricesTwd, renewalPlan, siteUrl, termOf, updatePlanFor } from "./site";

const PLAN_NAME: Record<Order["plan"], string> = {
  founding: "Founding member",
  pro: "Pro (one-time, 1 year of updates)",
  team: "Team, 5 seats (one-time, 1 year of updates)",
  monthly: "Pro monthly",
  yearly: "Pro yearly",
  teamYearly: "Team yearly (5 seats)",
  proUpdate: "Pro updates, 1 more year",
  teamUpdate: "Team updates, 1 more year (5 seats)",
};

const day = (iso: string) => iso.slice(0, 10);

/** 訂閱一期的金額，照這把授權的扣款管道（Polar 美金、SHOPLINE 新台幣）。 */
function termPrice(license: Pick<License, "plan" | "renewVia">) {
  const plan = renewalPlan(license.plan);
  if (!plan) return "";
  return license.renewVia === "shopline" ? `NT$${pricesTwd[plan].toLocaleString("en-US")}` : `US$${prices[plan]}`;
}

const manageUrl = () => `${siteUrl()}/account`;

async function send(to: string[], subject: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || to.length === 0) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? process.env.RESEND_ADMIN_FROM ?? "SunUI <onboarding@resend.dev>",
        // 買家按「回覆」時寄到這裡（synvize.com 的收信地址，由 Cloudflare Email Routing 轉到作者信箱）
        ...(process.env.RESEND_REPLY_TO ? { reply_to: process.env.RESEND_REPLY_TO } : {}),
        to,
        subject,
        text,
      }),
    });
    if (!response.ok) console.error(`[mail] Resend ${response.status}`);
    return response.ok;
  } catch {
    return false;
  }
}

export function sendLicenseEmail(order: Order, issued: Fulfilled) {
  const paid =
    order.provider === "polar" ? `Paid: ${orderAmountLabel(order)}.` : `Paid: ${orderAmountLabel(order)} (about US$${planUsd(order.plan)}).`;
  // 買斷的更新續購：不自動扣款，信裡不能寫「會自動續扣」
  if (issued.renewal && isUpdatePlan(order.plan)) {
    return send(
      [order.email],
      `Your SunUI updates now run until ${day(issued.expiresAt ?? "")}`,
      [
        `Thanks for adding another year to SunUI ${order.plan === "teamUpdate" ? "Team" : "Pro"}.`,
        paid,
        "",
        `New Pro blocks and updates now run until ${day(issued.expiresAt ?? "")}. The key stays the same${issued.key ? `: ${issued.key}` : ""}${order.plan === "teamUpdate" ? ", and all 5 Team keys are extended" : ""}, so there is nothing to change in your project.`,
        "This was a one-time charge. Nothing renews automatically; we email you a week before the year ends.",
        "",
        `Order ${order.id}. License terms: ${siteUrl()}/license`,
        "Reply to this email if you need help.",
      ].join("\n"),
    );
  }
  if (issued.renewal) {
    return send(
      [order.email],
      `Your SunUI Pro subscription is renewed`,
      [
        order.recurring ? `Your SunUI ${PLAN_NAME[order.plan]} subscription renewed automatically.` : `Thanks for renewing SunUI ${PLAN_NAME[order.plan]}.`,
        paid,
        "",
        `Your license now runs until ${day(issued.expiresAt ?? "")}. The key stays the same${issued.key ? `: ${issued.key}` : ""}, so there is nothing to change in your project.`,
        `It renews again automatically on that day. To cancel or change your card: ${manageUrl()}`,
        "",
        `Order ${order.id}. License terms: ${siteUrl()}/license`,
        "Reply to this email if you need help.",
      ].join("\n"),
    );
  }
  const key = issued.key ?? "";
  return send(
    [order.email],
    `Your SunUI ${PLAN_NAME[order.plan]} license`,
    [
      `Thanks for buying SunUI ${PLAN_NAME[order.plan]}.`,
      paid,
      ...(issued.expiresAt && isBuyoutWithUpdates(order.plan)
        ? [
            `The license is yours forever. New Pro blocks and updates are included until ${day(issued.expiresAt)}.`,
            order.bindCard
              ? `You paid by card, so the next year of updates renews automatically on ${day(issued.expiresAt)} at NT$${pricesTwd[updatePlanFor(order.plan) ?? "proUpdate"].toLocaleString("en-US")}, and every year after that. We email you 7 days before each charge. Turn it off anytime at ${manageUrl()}; everything you installed keeps working.`
              : `After that, everything you installed keeps working. If you want another year of new blocks, it is US$${prices[updatePlanFor(order.plan) ?? "proUpdate"]}, charged once and never automatically. We email you a week before the year ends.`,
          ]
        : issued.expiresAt
        ? [
            `Your subscription renews automatically on ${day(issued.expiresAt)} and every ${isSubscription(order.plan) ? termOf(order.plan) : "year"} after that, at the same price, until you cancel. We email you 7 days before each charge.`,
            `Cancel anytime at ${manageUrl()}. After you cancel, Pro stays active until the end of the period you paid for.`,
          ]
        : []),
      "",
      ...(issued.seatKeys
        ? [
            `Your Team license has ${issued.seatKeys.length} keys, one per developer. Give each person their own key; we can replace a single key later (for example when someone leaves) without touching the others.`,
            "",
            ...issued.seatKeys.map((k, i) => `Seat ${i + 1}: ${k}`),
            "",
            "Each developer sets up their own key:",
          ]
        : [`License key: ${key}`]),
      "",
      "1. Add it to .env.local:",
      `   SUNUI_LICENSE_KEY=${key}`,
      "2. Add the Pro registry to components.json:",
      `   "registries": { "@sunui-pro": { "url": "${siteUrl()}/r/pro/{name}.json", "headers": { "Authorization": "Bearer \${SUNUI_LICENSE_KEY}" } } }`,
      "3. Install a block:",
      "   npx shadcn@latest add @sunui-pro/coupon-claim-card",
      "",
      `Order ${order.id}. License terms: ${siteUrl()}/license`,
      "Keep this key private. Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 後台重發授權碼後，把新的那一把寄給買家（Team 寄給購買人，由他轉交給成員）。 */
export function sendReissuedKey(license: License, key: string) {
  const seat = license.seat ? ` (Team seat ${license.seat})` : "";
  return send(
    [license.email],
    `Your new SunUI license key${seat}`,
    [
      `We replaced a SunUI license key${seat} at your request. The old key (${license.display}) no longer works for new installs.`,
      "",
      `New key: ${key}`,
      "",
      "Update SUNUI_LICENSE_KEY in .env.local with the new key. Blocks already installed keep working.",
      "Reply to this email if you did not ask for this.",
    ].join("\n"),
  );
}

export function notifyOwner(order: Order, issued?: Fulfilled) {
  const owners = (process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  const kind = issued?.renewal ? "續約" : "新訂單";
  const until = issued?.expiresAt ? `\n到期 ${day(issued.expiresAt)}` : "";
  return send(
    owners,
    `${kind}：SunUI ${PLAN_NAME[order.plan]} ${orderAmountLabel(order)}`,
    `訂單 ${order.id}\n方案 ${PLAN_NAME[order.plan]}，${order.provider === "polar" ? "Polar 美金" : "SHOPLINE 新台幣"}${until}\n後台：${siteUrl()}/admin/orders`,
  );
}

/** 付了錢但沒有延長任何授權（目標授權已撤銷或不見了）：通知作者到 SHOPLINE / Polar 後台退款。 */
export function notifyOwnerOrphan(order: Order) {
  const owners = (process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  return send(
    owners,
    `要退款：SunUI ${PLAN_NAME[order.plan]} ${orderAmountLabel(order)} 沒有延長任何授權`,
    [
      `訂單 ${order.id} 已付款，但要延長的授權（${order.target ?? "依 email"}）已撤銷或不存在，所以沒有延長任何授權。`,
      order.recurring ? "這是自動續扣的那一期，該授權的自動續扣已經關閉。" : "",
      `請到${order.provider === "polar" ? " Polar" : " SHOPLINE"} 後台退款。後台：${siteUrl()}/admin/orders`,
    ].filter(Boolean).join("\n"),
  );
}

/** 疑似分享：同一把授權碼一天內從超過 10 個 IP 安裝。只通知作者，由作者決定要不要在後台重發。 */
export function notifyOwnerSharing(license: License, ips: number) {
  const owners = (process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  const seat = license.seat ? `（Team 席位 ${license.seat}）` : "";
  return send(
    owners,
    `疑似分享：授權碼 ${license.display} 今天從 ${ips} 個 IP 安裝`,
    [
      `授權碼 ${license.display}${seat}，方案 ${PLAN_NAME[license.plan]}，訂單 ${license.orderId}。`,
      `今天從大約 ${ips} 個不同 IP 安裝 Pro block。超過 20 個會自動擋下。`,
      "",
      "換網路、出差、VPN 也會多幾個 IP，不一定是分享。授權碼不小心流出去：到後台「授權使用」按「重發」，買家會收到新的一把。買家自己公開或轉分享：按「停權」，不會寄新的：",
      `${siteUrl()}/admin/licenses`,
    ].join("\n"),
  );
}

/** 舊的預付制授權（2026-11-20 前買的，沒有綁卡）到期前的提醒信。再訂一次會變成自動續扣，授權碼不變。 */
export function sendRenewalReminder(license: License) {
  const ends = day(license.expiresAt ?? "");
  return send(
    [license.email],
    `Your SunUI Pro subscription ends on ${ends}`,
    [
      `Your SunUI Pro subscription (${license.display}) ends on ${ends}. It was paid in advance, so it does not renew by itself.`,
      "",
      "Blocks you already installed keep working after that. You just cannot install new Pro blocks or get updates.",
      "",
      `To keep going, subscribe again with this same email: US$${prices.monthly} a month or US$${prices.yearly} a year. The key stays the same. New subscriptions renew automatically and you can cancel anytime:`,
      `${siteUrl()}/pricing#subscribe`,
      "",
      `Or buy Pro once for US$${prices.pro}, with a year of updates included.`,
      "Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 買斷附的一年更新期結束前 7 天：已下載的永久可用，想要新區塊再買一年（不自動扣款）。 */
export function sendUpdatesEnding(license: License) {
  const ends = day(license.expiresAt ?? "");
  const update = updatePlanFor(license.plan) ?? "proUpdate";
  const team = license.plan === "team";
  return send(
    [license.email],
    `Your year of SunUI updates ends on ${ends}`,
    [
      `The year of new blocks and updates on your SunUI ${team ? "Team" : "Pro"} license (${license.display}) ends on ${ends}.`,
      "",
      "Nothing changes for what you already have: the license is yours and every block you installed keeps working, in client projects too. Nothing will be charged.",
      "",
      `If you want the next year of new Pro blocks and updates${team ? " for all 5 keys" : ""}, it is US$${prices[update]} (NT$${pricesTwd[update].toLocaleString("en-US")}), charged once. The key stays the same:`,
      `${siteUrl()}/checkout/${update}`,
      "",
      "Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 自動續扣前 7 天的通知：哪天扣、扣多少、怎麼取消。 */
export function sendUpcomingCharge(license: License) {
  const on = day(license.expiresAt ?? "");
  return send(
    [license.email],
    `Your SunUI Pro subscription renews on ${on}`,
    [
      `Your SunUI ${PLAN_NAME[license.plan]} subscription (${license.display}) renews automatically on ${on}. We will charge ${termPrice(license)} to the card on file.`,
      "",
      "Nothing to do if you want to keep it. Your key stays the same.",
      "",
      `To cancel or change your card before then: ${manageUrl()}`,
      "If you cancel, Pro stays active until the end of the period you already paid for, and nothing more is charged.",
      "Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 已取消、這期快結束：確認不會再扣款。 */
export function sendSubscriptionEnding(license: License) {
  const ends = day(license.expiresAt ?? "");
  return send(
    [license.email],
    `Your SunUI Pro subscription ends on ${ends}`,
    [
      `You canceled SunUI ${PLAN_NAME[license.plan]} (${license.display}). It stays active until ${ends} and will not be charged again.`,
      "",
      "Blocks you already installed keep working after that. You just cannot install new Pro blocks or get updates.",
      "",
      `Changed your mind? Turn renewal back on before ${ends}: ${manageUrl()}`,
      `Or buy Pro once for US$${prices.pro}, with a year of updates included: ${siteUrl()}/pricing#lifetime`,
    ].join("\n"),
  );
}

/** 刷卡買斷：一年更新期快結束、7 天後自動續購。授權本身不受影響。 */
export function sendUpdatesRenewing(license: License) {
  const on = day(license.expiresAt ?? "");
  const team = license.plan === "team";
  return send(
    [license.email],
    `Your SunUI updates renew on ${on}`,
    [
      `The next year of new blocks and updates for your SunUI ${team ? "Team" : "Pro"} license (${license.display}) renews automatically on ${on}. We will charge ${termPrice(license)} to the card on file.`,
      "",
      "Nothing to do if you want to keep getting new blocks. Your key stays the same.",
      "",
      `Don't need another year? Turn it off before then: ${manageUrl()}`,
      "The license stays yours either way, and everything you installed keeps working.",
      "Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 刷卡買斷：自動續購重試用完，停止續購。授權仍是客戶的，只是更新期結束。 */
export function sendUpdatesRenewalStopped(license: License) {
  const update = updatePlanFor(license.plan) ?? "proUpdate";
  return send(
    [license.email],
    "Your SunUI updates did not renew",
    [
      `We could not charge your card for another year of updates on SunUI ${license.plan === "team" ? "Team" : "Pro"} (${license.display}) after several tries, so automatic renewal is now off and nothing more will be charged.`,
      "",
      "The license is still yours and every block you installed keeps working. To get new blocks again, add a year of updates (the key stays the same):",
      `${siteUrl()}/checkout/${update}`,
    ].join("\n"),
  );
}

/** 續扣失敗（第一次）：請客戶換卡。寬限期內授權照常可用。 */
export function sendPaymentFailed(license: License) {
  const what = isBuyoutWithUpdates(license.plan) ? "another year of updates on" : "your";
  return send(
    [license.email],
    "Your SunUI Pro payment did not go through",
    [
      `We could not charge ${termPrice(license)} for ${what} SunUI ${PLAN_NAME[license.plan]}${isBuyoutWithUpdates(license.plan) ? "" : " subscription"} (${license.display}).`,
      "",
      "Pro keeps working for 7 more days while we try again. To avoid an interruption, update your card:",
      manageUrl(),
      "",
      "Blocks you already installed keep working either way. Reply to this email if you need help.",
    ].join("\n"),
  );
}

/** 續扣重試用完：訂閱結束。 */
export function sendSubscriptionEnded(license: License) {
  return send(
    [license.email],
    "Your SunUI Pro subscription has ended",
    [
      `We could not renew SunUI ${PLAN_NAME[license.plan]} (${license.display}) after several tries, so the subscription has ended and your card will not be charged again.`,
      "",
      "Blocks you already installed keep working. To install new Pro blocks again, subscribe with this same email (the key stays the same):",
      `${siteUrl()}/pricing#subscribe`,
    ].join("\n"),
  );
}

/** 管理訂閱的登入連結（/account）。 */
export function sendAccountLink(email: string, link: string) {
  return send(
    [email],
    "Manage your SunUI Pro subscription",
    [
      "Open this link to see your subscription, cancel it, or change your card. It works for 24 hours.",
      "",
      link,
      "",
      "If you did not ask for this, you can ignore this email.",
    ].join("\n"),
  );
}

/** 登入驗證碼。文字由呼叫端依語言給（lib/messages.ts 的 login.mail）。 */
export function sendLoginCode(email: string, code: string, copy: { subject: string; body: string; ignore: string }) {
  return send([email], copy.subject.replace("{code}", code), [copy.body, "", code, "", copy.ignore].join("\n"));
}
