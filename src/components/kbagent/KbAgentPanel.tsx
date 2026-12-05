import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT, type UiKey } from "@/i18n/ui";

/**
 * Local service of the knowledge-base agent (`bun run kb:agent`, pipeline/navkb/agent.py), listening on
 * this computer only. The page shows what the agent answers; it never decides whether a rule changed.
 * For a changed PDF a language model proposes rule rows (D31); the agent's validator has already checked
 * each one, and the page only shows the result.
 */
export const AGENT_URL = "http://127.0.0.1:8766";

type FileStatus = "unchanged" | "modified" | "missing" | "new";
export type Verdict = "unchanged" | "no_rule_change" | "proposal" | "review_needed";

export interface AgentFile {
  file: string;
  sourceId: string | null;
  kind: "pdf" | "table" | "metadata";
  status: FileStatus;
  sha256: string | null;
  knownSha256: string | null;
  citedBy: number;
}

interface GoldTests {
  passed: number;
  total: number;
  safetyErrors: number;
  safetyDetails: string[];
}

export interface AgentProposal {
  id: string;
  permissions: { key: string; labelBefore: string | null; labelAfter: string | null }[];
  conflictsAdded: string[];
  conflictsRemoved: string[];
  rules: string[];
  testsBefore: GoldTests;
  testsAfter: GoldTests;
}

type Params = Record<string, unknown> | null;

export interface AgentChange {
  action: "keep" | "modify" | "retire" | "add" | "review";
  ruleId: string;
  reason: string;
  accepted: boolean;
  messages: string[];
  before?: Params;
  after?: Params;
}

export interface AgentImpact {
  file: string;
  ruleId: string;
  page: number | null;
  quote: string;
  reason: string;
  verified: boolean;
}

export interface AgentLlm {
  model: string;
  calls: number;
  seconds: number;
  tokens: number;
}

export interface AgentScan {
  knowledgeVersion: string;
  files: AgentFile[];
  llmModel?: string | null | undefined;
}

export interface AgentCheck extends AgentScan {
  verdict: Verdict;
  newFiles: string[];
  changedPages: Record<string, number[]>;
  rulesOnChangedPages: string[];
  issues: { id: string; check: string; message: string }[];
  proposal: AgentProposal | null;
  changes?: AgentChange[];
  impacts?: AgentImpact[];
  llm?: AgentLlm | null;
  llmError?: string | null;
  seconds: number;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

class AgentReplyError extends Error {}

async function call<T>(fetchImpl: FetchLike, path: string, body?: unknown): Promise<T> {
  const init =
    body === undefined
      ? undefined
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        };
  const response = await fetchImpl(`${AGENT_URL}${path}`, init);
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new AgentReplyError(data.error ?? String(response.status));
  return data;
}

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "offline" }
  | { kind: "error"; message: string }
  | { kind: "done"; result: AgentCheck };

const statusVariant: Record<FileStatus, "outline" | "secondary" | "destructive" | "default"> = {
  unchanged: "outline",
  modified: "default",
  missing: "destructive",
  new: "secondary",
};

export function KbAgentPanel({ fetchImpl = fetch }: { fetchImpl?: FetchLike }) {
  const t = useT();
  const [scan, setScan] = useState<AgentScan | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [approver, setApprover] = useState("");
  const [applied, setApplied] = useState<string | null>(null);

  const fail = useCallback((error: unknown) => {
    setState(
      error instanceof AgentReplyError
        ? { kind: "error", message: error.message }
        : { kind: "offline" },
    );
  }, []);

  const refresh = useCallback(() => {
    call<AgentScan>(fetchImpl, "/scan").then(setScan, fail);
  }, [fetchImpl, fail]);

  useEffect(refresh, [refresh]);

  async function runCheck() {
    setState({ kind: "checking" });
    setApplied(null);
    try {
      const result = await call<AgentCheck>(fetchImpl, "/check", {});
      setScan((previous) => ({ ...result, llmModel: previous?.llmModel }));
      setState({ kind: "done", result });
    } catch (error) {
      fail(error);
    }
  }

  async function applyProposal(id: string) {
    try {
      const { version } = await call<{ version: string }>(fetchImpl, "/apply", {
        id,
        by: approver.trim(),
      });
      setApplied(version);
      setState({ kind: "idle" });
      refresh();
    } catch (error) {
      fail(error);
    }
  }

  const files = state.kind === "done" ? state.result.files : (scan?.files ?? []);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-6 lg:px-6">
      <h1 className="text-[26px] font-semibold leading-tight">{t("page.kbAgent")}</h1>
      <p className="mt-2 max-w-[760px] text-muted-foreground">{t("kbAgent.intro")}</p>
      {scan && (
        <p className="mt-3 font-mono text-sm">
          {t("kbAgent.version", { version: scan.knowledgeVersion })}
        </p>
      )}
      {scan && scan.llmModel !== undefined && (
        <p className="mt-1 text-sm text-muted-foreground">
          {scan.llmModel ? t("kbAgent.llm.model", { model: scan.llmModel }) : t("kbAgent.llm.none")}
        </p>
      )}

      <Button className="mt-4" onClick={runCheck} disabled={state.kind === "checking"}>
        {state.kind === "checking" ? t("kbAgent.checking") : t("kbAgent.check")}
      </Button>

      {state.kind === "offline" && (
        <p role="alert" className="mt-4 font-medium">
          {t("kbAgent.offline")}
        </p>
      )}
      {state.kind === "error" && (
        <p role="alert" className="mt-4 font-medium">
          {t("kbAgent.error", { message: state.message })}
        </p>
      )}
      {applied && (
        <p role="status" className="mt-4 font-medium">
          {t("kbAgent.applied", { version: applied })}
        </p>
      )}

      {files.length > 0 && (
        <table className="mt-6 w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-medium">{t("kbAgent.col.file")}</th>
              <th className="py-1 pr-3 font-medium">{t("kbAgent.col.status")}</th>
              <th className="py-1 pr-3 font-medium">{t("kbAgent.col.hash")}</th>
              <th className="py-1 font-medium">{t("kbAgent.col.usedBy")}</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.file} className="border-t">
                <td className="py-1.5 pr-3">
                  {file.sourceId ? `${file.sourceId} · ` : ""}
                  {file.file.split("/").pop()}
                </td>
                <td className="py-1.5 pr-3">
                  <Badge variant={statusVariant[file.status]}>
                    {t(`kbAgent.status.${file.status}` as UiKey)}
                  </Badge>
                </td>
                <td className="py-1.5 pr-3 font-mono text-xs">
                  {file.sha256?.slice(0, 12) ?? "—"}
                </td>
                <td className="py-1.5">
                  {file.status === "new"
                    ? "—"
                    : t(`kbAgent.usedBy.${file.kind}` as UiKey, { n: file.citedBy })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {state.kind === "done" && (
        <VerdictBox
          result={state.result}
          approver={approver}
          onApprover={setApprover}
          onApply={applyProposal}
        />
      )}
    </section>
  );
}

function VerdictBox({
  result,
  approver,
  onApprover,
  onApply,
}: {
  result: AgentCheck;
  approver: string;
  onApprover: (name: string) => void;
  onApply: (id: string) => void;
}) {
  const t = useT();
  const proposal = result.proposal;
  const blocked = proposal ? proposal.testsAfter.safetyErrors > 0 : true;
  return (
    <div className="mt-6 rounded-md border p-4" data-verdict={result.verdict}>
      <p className="font-medium">{t(`kbAgent.verdict.${result.verdict}` as UiKey)}</p>
      {result.newFiles.map((file) => (
        <p key={file} className="mt-2 text-sm">
          {t("kbAgent.newFile", { file })}
        </p>
      ))}
      {Object.entries(result.changedPages).map(([doc, pages]) => (
        <p key={doc} className="mt-2 text-sm">
          {t("kbAgent.changedPages", { doc, pages: pages.join(", ") })}
        </p>
      ))}
      <IdList title={t("kbAgent.rulesOnPages")} ids={result.rulesOnChangedPages} />
      <ModelReading result={result} />
      {result.issues.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-medium">{t("kbAgent.issues")}</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {result.issues.map((issue, i) => (
              <li key={`${issue.id}-${i}`}>
                <span className="font-mono">{issue.id}</span>: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      {proposal && (
        <>
          {proposal.permissions.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium">{t("kbAgent.permissions")}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {proposal.permissions.map((row) => (
                  <li key={row.key}>
                    <span className="font-mono">{row.key}</span>: {row.labelBefore ?? "—"} →{" "}
                    {row.labelAfter ?? "—"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <IdList title={t("kbAgent.conflictsRemoved")} ids={proposal.conflictsRemoved} />
          <IdList title={t("kbAgent.conflictsAdded")} ids={proposal.conflictsAdded} />
          <IdList title={t("kbAgent.rulesChanged")} ids={proposal.rules} />
          <p className="mt-3 text-sm">
            {t("kbAgent.tests", {
              before: proposal.testsBefore.passed,
              beforeTotal: proposal.testsBefore.total,
              after: proposal.testsAfter.passed,
              afterTotal: proposal.testsAfter.total,
            })}
          </p>
          {proposal.testsAfter.safetyErrors > 0 && (
            <div role="alert" className="mt-2 text-sm font-medium">
              <p>{t("kbAgent.safety", { n: proposal.testsAfter.safetyErrors })}</p>
              <ul className="list-disc pl-5 font-normal">
                {proposal.testsAfter.safetyDetails.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="text-sm" htmlFor="kb-agent-approver">
              {t("kbAgent.approver")}
            </label>
            <Input
              id="kb-agent-approver"
              className="w-56"
              value={approver}
              onChange={(event) => onApprover(event.target.value)}
            />
            <Button
              onClick={() => onApply(proposal.id)}
              disabled={blocked || approver.trim() === ""}
            >
              {t("kbAgent.apply")}
            </Button>
          </div>
        </>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        {t("kbAgent.duration", { s: result.seconds })}
      </p>
    </div>
  );
}

function ModelReading({ result }: { result: AgentCheck }) {
  const t = useT();
  const changes = result.changes ?? [];
  const impacts = result.impacts ?? [];
  if (!result.llm && !result.llmError && changes.length === 0 && impacts.length === 0) return null;
  return (
    <div className="mt-3 rounded-md bg-muted/40 p-3" data-testid="kb-agent-llm">
      {result.llm && (
        <p className="text-sm font-medium">
          {t("kbAgent.llm.title", {
            model: result.llm.model,
            calls: result.llm.calls,
            s: result.llm.seconds,
            tokens: result.llm.tokens,
          })}
        </p>
      )}
      {result.llmError && (
        <p role="alert" className="text-sm font-medium">
          {t("kbAgent.llm.error", { error: result.llmError })}
        </p>
      )}
      {changes.length > 0 && (
        <>
          <p className="mt-2 text-sm font-medium">{t("kbAgent.llm.changes")}</p>
          <ul className="mt-1 space-y-1.5 text-sm">
            {changes.map((change, i) => (
              <li key={`${change.ruleId}-${i}`}>
                <span className="font-mono">{change.ruleId}</span>{" "}
                <Badge variant={change.action === "keep" ? "outline" : "default"}>
                  {t(`kbAgent.action.${change.action}` as UiKey)}
                </Badge>{" "}
                {change.action !== "keep" && (
                  <Badge variant={change.accepted ? "secondary" : "destructive"}>
                    {change.accepted ? t("kbAgent.change.accepted") : t("kbAgent.change.rejected")}
                  </Badge>
                )}
                {change.reason && <span className="ml-1">{change.reason}</span>}
                <ParamsDiff before={change.before} after={change.after} />
                {change.messages.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-muted-foreground">
                    {change.messages.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{t("kbAgent.llm.note")}</p>
        </>
      )}
      {impacts.length > 0 && (
        <>
          <p className="mt-2 text-sm font-medium">{t("kbAgent.impacts")}</p>
          <ul className="mt-1 space-y-1.5 text-sm">
            {impacts.map((impact, i) => (
              <li
                key={`${impact.ruleId}-${i}`}
                className={impact.verified ? "" : "text-muted-foreground line-through"}
              >
                <span className="font-mono">{impact.ruleId}</span>: {impact.reason}{" "}
                <span className="text-xs">
                  (
                  {impact.verified
                    ? t("kbAgent.impact.verified", { page: impact.page ?? "?" })
                    : t("kbAgent.impact.unverified", { page: impact.page ?? "?" })}
                  )
                </span>
                {impact.verified && <q className="block text-xs italic">{impact.quote}</q>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Only the parameters whose value differs, as the agent sent them (no interpretation). */
function ParamsDiff({
  before,
  after,
}: {
  before?: Params | undefined;
  after?: Params | undefined;
}) {
  if (!before || !after) return null;
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  if (keys.length === 0) return null;
  return (
    <ul className="pl-5 font-mono text-xs">
      {keys.map((key) => (
        <li key={key}>
          {key}: {JSON.stringify(before[key])} → {JSON.stringify(after[key])}
        </li>
      ))}
    </ul>
  );
}

function IdList({ title, ids }: { title: string; ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 font-mono text-xs">{ids.join(", ")}</p>
    </div>
  );
}
