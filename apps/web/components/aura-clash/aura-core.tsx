// 型錄內部的匯入路徑。aura 系列的 Pro block 寫 `@/components/aura-clash/aura-core`，shadcn 安裝時整個 aura-clash 資料夾放進買家的 components；
// 在這個 repo 裡轉接到 registry/lab 的原始檔（vendored 的 Aura Clash UI，MIT），兩邊只有一份程式。
export * from "@/registry/lab/aura-clash/aura-core";
