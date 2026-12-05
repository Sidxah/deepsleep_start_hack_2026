import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppStateProvider, useAppState } from "@/components/app/AppState";
import {
  AGENT_URL,
  KbAgentPanel,
  type AgentCheck,
  type AgentFile,
  type AgentProposal,
} from "@/components/kbagent/KbAgentPanel";
import { translate } from "@/i18n/ui";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const table: AgentFile = {
  file: "02_Cantonal_table.xlsx",
  sourceId: "T01",
  kind: "table",
  status: "unchanged",
  sha256: "5a4e619432aa",
  knownSha256: "5a4e619432aa",
  citedBy: 208,
};
const plan: AgentFile = {
  file: "01_Official_documents/plan.pdf",
  sourceId: "D01",
  kind: "pdf",
  status: "unchanged",
  sha256: "2b1612b9f2aa",
  knownSha256: "2b1612b9f2aa",
  citedBy: 40,
};
const scan = { knowledgeVersion: "2026-12-05.1", files: [plan, table] };
const base: AgentCheck = {
  ...scan,
  verdict: "unchanged",
  newFiles: [],
  changedPages: {},
  rulesOnChangedPages: [],
  issues: [],
  proposal: null,
  seconds: 0.1,
};
const proposal: AgentProposal = {
  id: "2026-12-05-agent",
  permissions: [
    { key: "NE|pneumococcal", labelBefore: "Not in cantonal list", labelAfter: "Allowed" },
  ],
  conflictsAdded: [],
  conflictsRemoved: ["NE|pneumococcal|status"],
  rules: [],
  testsBefore: { passed: 16, total: 16, safetyErrors: 0, safetyDetails: [] },
  testsAfter: { passed: 16, total: 16, safetyErrors: 0, safetyDetails: [] },
};

type Call = { url: string; body: unknown };

function agentReplying(
  check: AgentCheck,
  apply: { status: number; body: unknown } = { status: 200, body: { version: "2026-12-05.2" } },
) {
  const calls: Call[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const reply = url.endsWith("/scan")
      ? { status: 200, body: scan }
      : url.endsWith("/check")
        ? { status: 200, body: check }
        : apply;
    return new Response(JSON.stringify(reply.body), { status: reply.status });
  };
  return { fetchImpl, calls };
}

function LangSwitch() {
  const { setLang } = useAppState();
  return <button onClick={() => setLang("fr")}>FR</button>;
}

function show(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>) {
  render(
    <AppStateProvider>
      <LangSwitch />
      <KbAgentPanel fetchImpl={fetchImpl} />
    </AppStateProvider>,
  );
}

async function check(lang: "de" | "fr" = "de") {
  if (lang === "fr") fireEvent.click(screen.getByRole("button", { name: "FR" }));
  fireEvent.click(await screen.findByRole("button", { name: translate(lang, "kbAgent.check") }));
}

describe("knowledge-base agent page", () => {
  it("says how to start the agent when it does not answer", async () => {
    show(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(translate("de", "kbAgent.offline"));
  });

  it("shows the files and their hashes from the agent, then 'nothing to do' when nothing changed", async () => {
    const { fetchImpl, calls } = agentReplying(base);
    show(fetchImpl);
    expect(
      await screen.findByText(translate("de", "kbAgent.version", { version: "2026-12-05.1" })),
    ).toBeInTheDocument();
    expect(screen.getByText("5a4e619432aa")).toBeInTheDocument();
    expect(
      screen.getByText(translate("de", "kbAgent.usedBy.table", { n: 208 })),
    ).toBeInTheDocument();
    await check();
    expect(
      await screen.findByText(translate("de", "kbAgent.verdict.unchanged")),
    ).toBeInTheDocument();
    expect(calls.map((c) => c.url)).toEqual([`${AGENT_URL}/scan`, `${AGENT_URL}/check`]);
    expect(screen.queryByRole("button", { name: translate("de", "kbAgent.apply") })).toBeNull();
  });

  it.each(["de", "fr"] as const)(
    "a changed file that changes no rule leaves the base as it is (%s)",
    async (lang) => {
      const { fetchImpl } = agentReplying({
        ...base,
        verdict: "no_rule_change",
        files: [plan, { ...table, status: "modified", sha256: "ffffffffffff" }],
      });
      show(fetchImpl);
      await check(lang);
      expect(
        await screen.findByText(translate(lang, "kbAgent.verdict.no_rule_change")),
      ).toBeInTheDocument();
      expect(screen.getByText(translate(lang, "kbAgent.status.modified"))).toBeInTheDocument();
    },
  );

  it.each(["de", "fr"] as const)(
    "lists the rules to re-read when a PDF changed, and proposes nothing (%s)",
    async (lang) => {
      const { fetchImpl } = agentReplying({
        ...base,
        verdict: "review_needed",
        changedPages: { D05: [4] },
        rulesOnChangedPages: ["RSV.REC.PREGNANCY"],
        issues: [{ id: "RSV.REC.PREGNANCY", check: "quote", message: "D05 p4: quote not found" }],
      });
      show(fetchImpl);
      await check(lang);
      expect(
        await screen.findByText(translate(lang, "kbAgent.verdict.review_needed")),
      ).toBeInTheDocument();
      expect(
        screen.getByText(translate(lang, "kbAgent.changedPages", { doc: "D05", pages: "4" })),
      ).toBeInTheDocument();
      expect(screen.getByText(/D05 p4: quote not found/)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: translate(lang, "kbAgent.apply") })).toBeNull();
    },
  );

  it("a proposal is applied only with the name of the person who approves", async () => {
    const { fetchImpl, calls } = agentReplying({ ...base, verdict: "proposal", proposal });
    show(fetchImpl);
    await check();
    expect(
      await screen.findByText(translate("de", "kbAgent.verdict.proposal")),
    ).toBeInTheDocument();
    expect(screen.getByText(/Not in cantonal list → Allowed/)).toBeInTheDocument();
    const apply = screen.getByRole("button", { name: translate("de", "kbAgent.apply") });
    expect(apply).toBeDisabled();
    fireEvent.change(screen.getByLabelText(translate("de", "kbAgent.approver")), {
      target: { value: "  Anis " },
    });
    expect(apply).toBeEnabled();
    fireEvent.click(apply);
    expect(await screen.findByRole("status")).toHaveTextContent(
      translate("de", "kbAgent.applied", { version: "2026-12-05.2" }),
    );
    expect(calls.find((c) => c.url.endsWith("/apply"))?.body).toEqual({
      id: "2026-12-05-agent",
      by: "Anis",
    });
  });

  it("a proposal with a safety error cannot be applied", async () => {
    const unsafe = {
      ...proposal,
      testsAfter: {
        passed: 15,
        total: 16,
        safetyErrors: 1,
        safetyDetails: [
          "04-b2-ne-67 pneumococcal permission: expected doctor_needed, got pharmacy_may_vaccinate",
        ],
      },
    };
    const { fetchImpl } = agentReplying({ ...base, verdict: "proposal", proposal: unsafe });
    show(fetchImpl);
    await check("fr");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      translate("fr", "kbAgent.safety", { n: 1 }),
    );
    fireEvent.change(screen.getByLabelText(translate("fr", "kbAgent.approver")), {
      target: { value: "Anis" },
    });
    expect(screen.getByRole("button", { name: translate("fr", "kbAgent.apply") })).toBeDisabled();
  });

  it("shows the agent's refusal as an error", async () => {
    const { fetchImpl } = agentReplying(
      { ...base, verdict: "proposal", proposal },
      { status: 422, body: { error: "proposal 2026-12-05-agent is approved, not proposed" } },
    );
    show(fetchImpl);
    await check();
    fireEvent.change(await screen.findByLabelText(translate("de", "kbAgent.approver")), {
      target: { value: "Anis" },
    });
    fireEvent.click(screen.getByRole("button", { name: translate("de", "kbAgent.apply") }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("is approved, not proposed"),
    );
  });
});
