import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppStateProvider, useAppState } from "@/components/app/AppState";
import { Button } from "@/components/ui/button";
import { HomePage } from "@/routes/index";
import { translate } from "@/i18n/ui";

function Destination() {
  const { pendingQuestion } = useAppState();
  return <output aria-label="pending question">{pendingQuestion}</output>;
}

function Shell() {
  const { setLang } = useAppState();
  return <><Button onClick={() => setLang("fr")}>FR</Button><Outlet /></>;
}

async function openHome() {
  const root = createRootRoute({ component: Shell });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: HomePage });
  const consultation = createRoute({ getParentRoute: () => root, path: "/consultation", component: Destination });
  const booklet = createRoute({ getParentRoute: () => root, path: "/booklet", component: Destination });
  const how = createRoute({ getParentRoute: () => root, path: "/how-it-works", component: Destination });
  const router = createRouter({ routeTree: root.addChildren([home, consultation, booklet, how]), history: createMemoryHistory({ initialEntries: ["/"] }) });
  render(<AppStateProvider><RouterProvider router={router} /></AppStateProvider>);
  await screen.findByRole("heading", { level: 1 });
  return router;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Home navigation", () => {
  it.each([
    ["home.scan.title", "/booklet"],
    ["home.new.title", "/consultation"],
  ] as const)("opens the requested destination for %s", async (key, path) => {
    const router = await openHome();
    fireEvent.click(screen.getByRole("link", { name: new RegExp(translate("de", key)) }));
    await waitFor(() => expect(router.state.location.pathname).toBe(path));
    expect(screen.getByLabelText("pending question").textContent).toBe("");
  });

  it.each(["de", "fr"] as const)("passes all %s examples in memory, not the URL or storage", async (lang) => {
    for (const key of ["home.ex1", "home.ex2", "home.ex3"] as const) {
      const router = await openHome();
      if (lang === "fr") fireEvent.click(screen.getByRole("button", { name: "FR" }));
      const question = translate(lang, key);
      fireEvent.click(screen.getByRole("link", { name: question }));
      await waitFor(() => expect(router.state.location.pathname).toBe("/consultation"));
      expect(screen.getByLabelText("pending question").textContent).toBe(question);
      expect(router.state.location.searchStr).toBe("");
      expect(router.state.location.hash).toBe("");
      expect(Object.keys(localStorage).filter((name) => name !== "vn.lang")).toEqual([]);
      expect(sessionStorage.length).toBe(0);
      cleanup();
      localStorage.clear();
    }
  });
});