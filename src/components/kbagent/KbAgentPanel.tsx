import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT, type UiKey } from "@/i18n/ui";

/**
 * Local service of the knowledge-base agent (`bun run kb:agent`, pipeline/navkb/agent.py), listening on
 * this computer only. The page shows what the agent answers; it never decides whether a rule changed.
 * For a changed PDF a language model proposes rule rows (D31); the agent's validator has already checked
 * each one, and the page only shows the result: the files that were updated, the proposed rule changes,
 * what a human must re-read, and the signature that applies a proposal.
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

export interface AgentQuote {
  docId: string | null;
  page: number | null;
  quote: string | null;
}

export interface AgentChange {
  action: "keep" | "modify" | "retire" | "add" | "review";
  ruleId: string;
  reason: string;
  accepted: boolean;
  messages: string[];
  before?: Params | undefined;
  after?: Params | undefined;
  quotesBefore?: AgentQuote[] | undefined;
  quotesAfter?: AgentQuote[] | undefined;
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

/** Left accent of the verdict: green when nothing is to do, brick when a human must act. */
const verdictAccent: Record<Verdict, string> = {
  unchanged: "border-status-ok",
  no_rule_change: "border-status-ok",
  proposal: "border-foreground",
  review_needed: "border-conflict",
};

const PROPOSED: AgentChange["action"][] = ["modify", "add", "retire"];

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

  return (
    <section className="mx-auto w-full max-w-[960px] px-4 py-6 lg:px-6">
      <h1 className="text-[26px] font-semibold leading-tight">{t("page.kbAgent")}</h1>
      <p className="mt-2 max-w-[760px] text-muted-foreground">{t("kbAgent.intro")}</p>
      {scan && (
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-mono">
            {t("kbAgent.version", { version: scan.knowledgeVersion })}
          </span>
          {scan.llmModel !== undefined && (
            <>
              {" · "}
              {scan.llmModel
                ? t("kbAgent.llm.model", { model: scan.llmModel })
                : t("kbAgent.llm.none")}
            </>
          )}
        </p>
      )}

      <Button className="mt-4" onClick={runCheck} disabled={state.kind === "checking"}>
        {state.kind === "checking" ? t("kbAgent.checking") : t("kbAgent.check")}
      </Button>

      {state.kind === "offline" && (
        <p role="alert" className="mt-4 border-l-2 border-conflict pl-3 font-medium">
          {t("kbAgent.offline")}
        </p>
      )}
      {state.kind === "error" && (
        <p role="alert" className="mt-4 border-l-2 border-conflict pl-3 font-medium">
          {t("kbAgent.error", { message: state.message })}
        </p>
      )}
      {applied && (
        <p role="status" className="mt-4 border-l-2 border-status-ok pl-3 font-medium">
          {t("kbAgent.applied", { version: applied })}
        </p>
      )}

      {state.kind === "done" ? (
        <Result
          result={state.result}
          approver={approver}
          onApprover={setApprover}
          onApply={applyProposal}
        />
      ) : (
        scan && <UpdatedFiles files={scan.files} changedPages={{}} />
      )}
    </section>
  );
}

function Result({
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
  const changes = result.changes ?? [];
  const proposed = changes.filter((c) => c.accepted && PROPOSED.includes(c.action));
  const kept = changes.filter((c) => c.action === "keep").map((c) => c.ruleId);
  return (
    <div className="mt-6 space-y-6" data-verdict={result.verdict}>
      <div className={`border-l-2 pl-3 ${verdictAccent[result.verdict]}`}>
        <p className="font-medium">{t(`kbAgent.verdict.${result.verdict}` as UiKey)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("kbAgent.duration", { s: result.seconds })}
          {result.llm && (
            <>
              {" · "}
              {t("kbAgent.llm.title", {
                model: result.llm.model,
                calls: result.llm.calls,
                s: result.llm.seconds,
                tokens: result.llm.tokens,
              })}
            </>
          )}
        </p>
      </div>

      <UpdatedFiles files={result.files} changedPages={result.changedPages} />

      {(proposed.length > 0 || (result.proposal?.permissions.length ?? 0) > 0) && (
        <div>
          <h2 className="text-lg font-semibold">{t("kbAgent.suggestions")}</h2>
          <div className="mt-3 space-y-3">
            {result.proposal?.permissions.map((row) => (
              <article key={row.key} className="rounded-xl border p-4" data-testid="kb-suggestion">
                <p className="text-sm font-medium">
                  {t("kbAgent.permissionRow", { key: row.key })}
                </p>
                <BeforeAfter rows={[{ key: "", before: row.labelBefore, after: row.labelAfter }]} />
              </article>
            ))}
            {proposed.map((change) => (
              <Suggestion key={change.ruleId} change={change} />
            ))}
          </div>
          {result.proposal && (
            <>
              <IdList
                title={t("kbAgent.conflictsRemoved")}
                ids={result.proposal.conflictsRemoved}
              />
              <IdList title={t("kbAgent.conflictsAdded")} ids={result.proposal.conflictsAdded} />
            </>
          )}
          {kept.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              {t("kbAgent.keptByModel", { ids: kept.join(", ") })}
            </p>
          )}
        </div>
      )}

      <ToReview result={result} />

      {result.proposal && (
        <Signature
          proposal={result.proposal}
          approver={approver}
          onApprover={onApprover}
          onApply={onApply}
        />
      )}
    </div>
  );
}

/** Only the files whose sha256 differs from knowledge.json (or that are new or missing). */
function UpdatedFiles({
  files,
  changedPages,
}: {
  files: AgentFile[];
  changedPages: Record<string, number[]>;
}) {
  const t = useT();
  const updated = files.filter((file) => file.status !== "unchanged");
  if (updated.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        {t("kbAgent.tracked", { n: files.length })}
      </p>
    );
  }
  return (
    <div className="mt-4">
      <h2 className="text-lg font-semibold">{t("kbAgent.updatedFiles")}</h2>
      <ul className="mt-2 divide-y rounded-xl border">
        {updated.map((file) => {
          const pages = file.sourceId ? changedPages[file.sourceId] : undefined;
          return (
            <li key={file.file} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
              <Badge variant={statusVariant[file.status]}>
                {t(`kbAgent.status.${file.status}` as UiKey)}
              </Badge>
              <span className="text-sm">
                {file.sourceId && <span className="font-mono">{file.sourceId} · </span>}
                {file.file.split("/").pop()}
              </span>
              {pages && pages.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {t("kbAgent.pages", { pages: pages.join(", ") })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One proposed rule change: what the model says, what changes in the row, the quotes that prove it. */
function Suggestion({ change }: { change: AgentChange }) {
  const t = useT();
  const before = change.quotesBefore ?? [];
  const after = change.quotesAfter ?? [];
  const removed = before.filter((q) => !after.some((a) => a.quote === q.quote));
  const added = after.filter((q) => !before.some((b) => b.quote === q.quote));
  return (
    <article className="rounded-xl border p-4" data-testid="kb-suggestion">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-medium">{change.ruleId}</span>
        <Badge>{t(`kbAgent.action.${change.action}` as UiKey)}</Badge>
        <Badge variant="outline" className="border-status-ok text-status-ok">
          {t("kbAgent.change.accepted")}
        </Badge>
      </div>
      {change.reason && (
        <p className="mt-2 text-sm">
          <span className="text-muted-foreground">{t("kbAgent.reasonLabel")} </span>
          {change.reason}
        </p>
      )}
      <BeforeAfter rows={paramChanges(change.before, change.after)} />
      {(removed.length > 0 || added.length > 0) && (
        <div className="mt-3 space-y-2 text-sm">
          {removed.map((q) => (
            <figure key={`old-${q.quote}`} className="border-l-2 border-conflict pl-3">
              <figcaption className="text-xs text-muted-foreground">
                {t("kbAgent.quoteOld", { doc: q.docId ?? "?", page: q.page ?? "?" })}
              </figcaption>
              <blockquote className="text-muted-foreground line-through">{q.quote}</blockquote>
            </figure>
          ))}
          {added.map((q) => (
            <figure key={`new-${q.quote}`} className="border-l-2 border-status-ok pl-3">
              <figcaption className="text-xs text-muted-foreground">
                {t("kbAgent.quoteNew", { doc: q.docId ?? "?", page: q.page ?? "?" })}
              </figcaption>
              <blockquote>{q.quote}</blockquote>
            </figure>
          ))}
        </div>
      )}
    </article>
  );
}

type Row = { key: string; before: unknown; after: unknown };

/** Leaves of the params that differ, as "path: before → after" (shown, never interpreted). */
function paramChanges(before?: Params, after?: Params): Row[] {
  const flat = (value: unknown, path: string, out: Map<string, unknown>) => {
    if (value !== null && typeof value === "object") {
      const entries = Array.isArray(value)
        ? value.map((item, i) => [`${path}[${i}]`, item] as const)
        : Object.entries(value).map(
            ([key, item]) => [path ? `${path}.${key}` : key, item] as const,
          );
      if (entries.length === 0 && path) out.set(path, value);
      for (const [key, item] of entries) flat(item, key, out);
    } else out.set(path, value);
    return out;
  };
  if (!after) return []; // a retired rule: the action says it
  const a = flat(before ?? {}, "", new Map());
  const b = flat(after ?? {}, "", new Map());
  return [...new Set([...a.keys(), ...b.keys()])]
    .filter((key) => JSON.stringify(a.get(key)) !== JSON.stringify(b.get(key)))
    .map((key) => ({ key, before: a.get(key), after: b.get(key) }));
}

function show(value: unknown): string {
  if (value === undefined) return "—";
  return typeof value === "string" ? value : JSON.stringify(value);
}

function BeforeAfter({ rows }: { rows: Row[] }) {
  const t = useT();
  if (rows.length === 0) return null;
  return (
    <table className="mt-3 w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr>
          {rows.some((row) => row.key) && <th className="font-medium" />}
          <th className="font-medium">{t("kbAgent.before")}</th>
          <th className="font-medium">{t("kbAgent.after")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key || "value"}>
            {rows.some((r) => r.key) && <td className="font-mono text-xs">{row.key}</td>}
            <td className="font-mono text-muted-foreground line-through">{show(row.before)}</td>
            <td className="font-mono font-medium">{show(row.after)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What a human must read: rows the validator rejected, "review" answers, rules on changed pages
 * without a model reading, validator issues, and the verified passages of a document that is not a source. */
function ToReview({ result }: { result: AgentCheck }) {
  const t = useT();
  const changes = (result.changes ?? []).filter(
    (c) => c.action === "review" || (!c.accepted && c.action !== "keep"),
  );
  const impacts = result.impacts ?? [];
  const verified = impacts.filter((impact) => impact.verified);
  const ignored = impacts.length - verified.length;
  const onPages = result.llm ? [] : result.rulesOnChangedPages;
  const newFiles = result.newFiles;
  const nothing =
    changes.length === 0 &&
    impacts.length === 0 &&
    onPages.length === 0 &&
    result.issues.length === 0 &&
    newFiles.length === 0 &&
    !result.llmError;
  if (nothing) return null;
  return (
    <div>
      <h2 className="text-lg font-semibold">{t("kbAgent.toReview")}</h2>
      <div className="mt-3 space-y-3 text-sm">
        {result.llmError && (
          <p role="alert" className="border-l-2 border-conflict pl-3">
            {t("kbAgent.llm.error", { error: result.llmError })}
          </p>
        )}
        {changes.map((change, i) => (
          <div key={`${change.ruleId}-${i}`} className="border-l-2 border-conflict pl-3">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-medium">{change.ruleId}</span>
              <Badge variant="outline">{t(`kbAgent.action.${change.action}` as UiKey)}</Badge>
              {change.action !== "review" && (
                <Badge variant="destructive">{t("kbAgent.change.rejected")}</Badge>
              )}
            </p>
            {change.reason && <p className="mt-1">{change.reason}</p>}
            {change.messages.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                {change.messages.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {onPages.length > 0 && (
          <div className="border-l-2 border-conflict pl-3">
            <p>{t("kbAgent.rulesOnPages")}</p>
            <p className="mt-1 font-mono text-xs">{onPages.join(", ")}</p>
          </div>
        )}
        {result.issues.length > 0 && (
          <div className="border-l-2 border-conflict pl-3">
            <p>{t("kbAgent.issues")}</p>
            <ul className="mt-1 list-disc pl-5 text-xs">
              {result.issues.map((issue, i) => (
                <li key={`${issue.id}-${i}`}>
                  <span className="font-mono">{issue.id}</span>: {issue.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        {newFiles.map((file) => (
          <p key={file} className="border-l-2 border-muted-foreground pl-3">
            {t("kbAgent.newFile", { file })}
          </p>
        ))}
        {verified.length > 0 && (
          <div className="border-l-2 border-conflict pl-3" data-testid="kb-impacts">
            <p>{t("kbAgent.impacts")}</p>
            <ul className="mt-2 space-y-2">
              {verified.map((impact, i) => (
                <li key={`${impact.ruleId}-${i}`}>
                  <span className="font-mono">{impact.ruleId}</span>: {impact.reason}{" "}
                  <span className="text-xs text-muted-foreground">
                    ({t("kbAgent.impact.verified", { page: impact.page ?? "?" })})
                  </span>
                  <blockquote className="mt-0.5 text-xs italic">{impact.quote}</blockquote>
                </li>
              ))}
            </ul>
          </div>
        )}
        {ignored > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("kbAgent.impactsIgnored", { n: ignored })}
          </p>
        )}
      </div>
    </div>
  );
}

/** The gold cases, then the name of the person who approves: nothing is applied without it. */
function Signature({
  proposal,
  approver,
  onApprover,
  onApply,
}: {
  proposal: AgentProposal;
  approver: string;
  onApprover: (name: string) => void;
  onApply: (id: string) => void;
}) {
  const t = useT();
  const blocked = proposal.testsAfter.safetyErrors > 0;
  return (
    <div className="rounded-xl border p-4">
      <h2 className="text-lg font-semibold">{t("kbAgent.signature")}</h2>
      <p className="mt-2 text-sm">
        {t("kbAgent.tests", {
          before: proposal.testsBefore.passed,
          beforeTotal: proposal.testsBefore.total,
          after: proposal.testsAfter.passed,
          afterTotal: proposal.testsAfter.total,
        })}
      </p>
      {blocked && (
        <div role="alert" className="mt-2 border-l-2 border-conflict pl-3 text-sm font-medium">
          <p>{t("kbAgent.safety", { n: proposal.testsAfter.safetyErrors })}</p>
          <ul className="list-disc pl-5 font-normal">
            {proposal.testsAfter.safetyDetails.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{t("kbAgent.signatureNote")}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium" htmlFor="kb-agent-approver">
          {t("kbAgent.approver")}
        </label>
        <Input
          id="kb-agent-approver"
          className="w-56"
          value={approver}
          onChange={(event) => onApprover(event.target.value)}
        />
        <Button onClick={() => onApply(proposal.id)} disabled={blocked || approver.trim() === ""}>
          {t("kbAgent.apply")}
        </Button>
      </div>
    </div>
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
