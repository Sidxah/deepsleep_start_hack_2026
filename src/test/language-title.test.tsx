import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, HeadContent, Outlet, RouterProvider } from "@tanstack/react-router";
import { afterEach, beforeEach, expect, it } from "vitest";
import { AppStateProvider, useAppState } from "@/components/app/AppState";
import { LanguagePageTitle } from "@/components/app/LanguagePageTitle";
import { Button } from "@/components/ui/button";
import { translate, type UiKey } from "@/i18n/ui";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
it("keeps FR titles authoritative over route HeadContent and late head writes on every content route", async () => {
  function Shell() { const state = useAppState(); return <><HeadContent /><LanguagePageTitle /><Button onClick={() => state.setLang("fr")}>FR</Button><Button onClick={() => state.setLang("de")}>DE</Button><Outlet /></>; }
  const pages: [string, UiKey][] = [["/", "page.home"], ["/consultation", "page.consultation"], ["/result", "page.result"], ["/booklet", "page.booklet"], ["/explain", "page.explain"], ["/how-it-works", "page.howItWorks"], ["/info/influenza", "page.info"]];
  const root = createRootRoute({ component: Shell });
  const children = pages.map(([path, key]) => createRoute({ getParentRoute: () => root, path, head: () => ({ meta: [{ title: `${translate("de", key)} | Impf-Navigator` }] }), component: () => <p>{path}</p> }));
  const router = createRouter({ routeTree: root.addChildren(children), history: createMemoryHistory({ initialEntries: ["/result"] }) });
  render(<AppStateProvider><RouterProvider router={router} /></AppStateProvider>);
  fireEvent.click(await screen.findByRole("button", { name: "FR" }));
  await waitFor(() => expect(document.title).toBe("Résultat | Navigateur vaccinal"));
  for (const [path, key] of pages) {
    await act(async () => { await router.navigate({ to: path }); });
    await waitFor(() => expect(document.title).toBe(`${translate("fr", key)} | Navigateur vaccinal`));
    act(() => { document.title = `${translate("de", key)} | Impf-Navigator`; });
    await waitFor(() => expect(document.title).toBe(`${translate("fr", key)} | Navigateur vaccinal`));
  }
  fireEvent.click(screen.getByRole("button", { name: "DE" }));
  await waitFor(() => expect(document.title).toBe("Information zur Impfung | Impf-Navigator"));
});