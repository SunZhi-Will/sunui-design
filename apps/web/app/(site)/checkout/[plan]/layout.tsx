import { CheckoutBeacon } from "@/components/checkout-beacon";
import { isPlan } from "@/lib/site";

// 只為了掛結帳頁的分步計數；頁面本身在 page.tsx。
export default async function CheckoutPlanLayout({ children, params }: { children: React.ReactNode; params: Promise<{ plan: string }> }) {
  const { plan } = await params;
  return (
    <>
      {children}
      {isPlan(plan) && <CheckoutBeacon plan={plan} />}
    </>
  );
}
