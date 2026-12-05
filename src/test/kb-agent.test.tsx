import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppStateProvider, useAppState } from "@/components/app/AppState";
import {
  AGENT_URL,
  KbAgentPanel,
  type AgentChange,
  type AgentCheck,
  type AgentFile,
  type AgentProposal,
  type AgentScan,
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
const scan: AgentScan = { knowledgeVersion: "2026-12-05.1", files: [plan, table] };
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
  scanned: AgentScan = scan,
) {
  const calls: Call[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const reply = url.endsWith("/scan")
      ? { status: 200, body: scanned }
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

  describe("the language model's reading of a changed PDF (D31)", () => {
    const modified: AgentChange = {
      action: "modify",
      ruleId: "DTP.BOOST.AGE_AT_DOSE",
      reason: "D01 p7: dT booster every 5 years with an immunodeficiency.",
      accepted: true,
      messages: [],
      before: { modifiers: [{ if: "immunodeficiency", years: 10 }], catchUpMissedBoosters: false },
      after: { modifiers: [{ if: "immunodeficiency", years: 5 }], catchUpMissedBoosters: false },
    };
    const rejected: AgentChange = {
      action: "modify",
      ruleId: "TBE.BOOSTER",
      reason: "booster every 7 years",
      accepted: false,
      messages: ["[quote] quote not found verbatim on D01 p22"],
    };
    const read = {
      ...base,
      verdict: "proposal" as const,
      proposal: { ...proposal, permissions: [], conflictsRemoved: [], rules: [modified.ruleId] },
      changedPages: { D01: [7] },
      changes: [
        modified,
        rejected,
        { ...modified, ruleId: "FLU.SEASON", action: "keep" as const, reason: "unchanged" },
      ],
      llm: { model: "moonshotai/Kimi-K3", calls: 1, seconds: 41.2, tokens: 61234 },
      llmError: null,
    };

    it.each(["de", "fr"] as const)(
      "shows each proposed rule, what changes in it, and what the validator rejected (%s)",
      async (lang) => {
        const { fetchImpl } = agentReplying(read, undefined, {
          ...scan,
          llmModel: "moonshotai/Kimi-K3",
        });
        show(fetchImpl);
        if (lang === "fr") fireEvent.click(screen.getByRole("button", { name: "FR" }));
        expect(
          await screen.findByText(
            translate(lang, "kbAgent.llm.model", { model: "moonshotai/Kimi-K3" }),
          ),
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: translate(lang, "kbAgent.check") }));
        const box = await screen.findByTestId("kb-agent-llm");
        expect(box).toHaveTextContent(
          translate(lang, "kbAgent.llm.title", {
            model: "moonshotai/Kimi-K3",
            calls: 1,
            s: 41.2,
            tokens: 61234,
          }),
        );
        expect(box).toHaveTextContent(modified.reason);
        expect(box).toHaveTextContent(
          'modifiers: [{"if":"immunodeficiency","years":10}] → [{"if":"immunodeficiency","years":5}]',
        );
        expect(box).not.toHaveTextContent("catchUpMissedBoosters"); // unchanged parameters are not listed
        expect(box).toHaveTextContent(translate(lang, "kbAgent.change.accepted"));
        expect(box).toHaveTextContent(translate(lang, "kbAgent.change.rejected"));
        expect(box).toHaveTextContent("[quote] quote not found verbatim on D01 p22");
        expect(box).toHaveTextContent(translate(lang, "kbAgent.action.keep"));
        expect(
          screen.getByRole("button", { name: translate(lang, "kbAgent.apply") }),
        ).toBeDisabled();
      },
    );

    it("says when no model is configured, and when the model failed", async () => {
      const { fetchImpl } = agentReplying(
        {
          ...base,
          verdict: "review_needed",
          changedPages: { D01: [7] },
          rulesOnChangedPages: ["DTP.BOOST.AGE_AT_DOSE"],
          llm: null,
          llmError: "timeout",
        },
        undefined,
        { ...scan, llmModel: null },
      );
      show(fetchImpl);
      expect(await screen.findByText(translate("de", "kbAgent.llm.none"))).toBeInTheDocument();
      await check();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        translate("de", "kbAgent.llm.error", { error: "timeout" }),
      );
      expect(screen.getByText("DTP.BOOST.AGE_AT_DOSE")).toBeInTheDocument();
    });

    it("lists what a document that is not a source would change, only with a passage found on its page", async () => {
      const { fetchImpl } = agentReplying({
        ...base,
        verdict: "review_needed",
        newFiles: ["01_Official_documents/BAG_new_plan.pdf"],
        impacts: [
          {
            file: "01_Official_documents/BAG_new_plan.pdf",
            ruleId: "DTP.BOOST.AGE_AT_DOSE",
            page: 7,
            quote: "alle 5 Jahre empfohlen.",
            reason: "dT every 5 years",
            verified: true,
          },
          {
            file: "01_Official_documents/BAG_new_plan.pdf",
            ruleId: "TBE.BOOSTER",
            page: 22,
            quote: "invented",
            reason: "invented",
            verified: false,
          },
        ],
        llm: { model: "moonshotai/Kimi-K3", calls: 2, seconds: 30, tokens: 9000 },
      });
      show(fetchImpl);
      await check("fr");
      const box = await screen.findByTestId("kb-agent-llm");
      expect(box).toHaveTextContent(translate("fr", "kbAgent.impacts"));
      expect(box).toHaveTextContent(translate("fr", "kbAgent.impact.verified", { page: 7 }));
      expect(box).toHaveTextContent("alle 5 Jahre empfohlen.");
      expect(box).toHaveTextContent(translate("fr", "kbAgent.impact.unverified", { page: 22 }));
      expect(
        screen.getByText(
          translate("fr", "kbAgent.newFile", { file: "01_Official_documents/BAG_new_plan.pdf" }),
        ),
      ).toBeInTheDocument();
    });
  });
});
