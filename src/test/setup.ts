import "@testing-library/jest-dom/vitest";

import { setStrictTemplates } from "@/i18n/answers";

// In tests an unknown answer-template key is a bug: throw instead of rendering the fallback sentence.
setStrictTemplates(true);

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
