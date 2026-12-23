// Catalog card stage: the real demo on the site preview background. Bundled by build.mjs into check-out (not committed: it contains Pro source).
import { createRoot } from "react-dom/client";
import { DemoLocaleProvider } from "@/lib/demo-locale";
import Demo from "@/registry/pro/pixel-weather/demo";
Element.prototype.setPointerCapture = () => {};
createRoot(document.getElementById("r")).render(<div data-preview-stage className="stage-dots flex min-h-dvh items-center justify-center p-4 sm:p-8"><div className="flex w-full justify-center"><DemoLocaleProvider><Demo /></DemoLocaleProvider></div></div>);
