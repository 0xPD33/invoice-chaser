"use client";

import { useCallback, useEffect, useState } from "react";
import { DraftResult } from "@/components/draft-result";
import { ResultSkeleton } from "@/components/result-skeleton";
import { AuthButton } from "@/components/auth-button";
import { ChatsSidebar } from "@/components/chats-sidebar";
import { SaveCtaBanner } from "@/components/save-cta-banner";
import { Composer } from "@/components/composer";
import { ChatBubble, SystemLine } from "@/components/chat-bubble";
import { InvoiceDropzone } from "@/components/invoice-dropzone";
import { ExampleInvoices } from "@/components/example-invoices";
import { ExtractedFieldsPreview } from "@/components/extracted-fields-preview";
import { ChatInvoiceCard } from "@/components/chat-invoice-card";
import { GenerationHistory } from "@/components/generation-history";
import { ProviderToggle, useProvider } from "@/components/provider-toggle";
import { Loader2, Menu, Paperclip, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type {
  Chat,
  ChatGeneration,
  ChatWithGenerations,
  DraftRequest,
  DraftResponse,
  ExtractedSituation,
} from "@/lib/schema";
import type {
  ExtractedInvoice,
  ExtractionApiResponse,
} from "@/lib/extraction-schema";

const PLACEHOLDER = `Acme Co owes $4,200 for the brand refresh, due March 6 (Net-30). Sarah said on the 12th it was "with finance." Two emails since, no reply. We've worked together two years.`;

type Tone = NonNullable<DraftRequest["user_tone_preference"]>;

export default function Page() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signInOpen, setSignInOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setAuthLoading(false);
    });
  }, []);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">
        Loading…
      </div>
    );
  }

  if (user) {
    return (
      <SignedInApp
        user={user}
        signInOpen={signInOpen}
        setSignInOpen={setSignInOpen}
        setUser={setUser}
      />
    );
  }

  return (
    <AnonApp
      signInOpen={signInOpen}
      setSignInOpen={setSignInOpen}
      setUser={setUser}
    />
  );
}

function SignedInApp({
  user,
  signInOpen,
  setSignInOpen,
  setUser,
}: {
  user: User;
  signInOpen: boolean;
  setSignInOpen: (v: boolean) => void;
  setUser: (u: User | null) => void;
}) {
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [generations, setGenerations] = useState<ChatGeneration[]>([]);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadingChat, setLoadingChat] = useState(false);

  const [situation, setSituation] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [days, setDays] = useState("");
  const [tone, setTone] = useState<Tone>("neutral");
  const [titleDraft, setTitleDraft] = useState("");

  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractionStatus, setExtractionStatus] = useState<string | null>(null);
  const [provider, setProvider] = useProvider();

  const applyChatToForm = useCallback((c: Chat) => {
    setSituation(c.situation ?? "");
    setAmount(c.amount_value != null ? String(c.amount_value) : "");
    setCurrency(c.amount_currency ?? "USD");
    setDays(c.days_overdue != null ? String(c.days_overdue) : "");
    setTone((c.user_tone_preference as Tone | null) ?? "neutral");
    setTitleDraft(c.title);
  }, []);

  const loadChat = useCallback(
    async (id: string) => {
      setLoadingChat(true);
      setError(null);
      try {
        const res = await fetch(`/api/chats/${id}`);
        if (!res.ok) {
          setError(`Failed to load chat (${res.status})`);
          return;
        }
        const json = (await res.json()) as ChatWithGenerations;
        setChat(json.chat);
        setGenerations(json.generations);
        setSignedUrl(json.invoice_signed_url);
        applyChatToForm(json.chat);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoadingChat(false);
      }
    },
    [applyChatToForm],
  );

  useEffect(() => {
    if (!selectedId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadChat(selectedId);
  }, [selectedId, loadChat]);

  function selectChatId(id: string | null) {
    setSelectedId(id);
    if (!id) {
      setChat(null);
      setGenerations([]);
      setSignedUrl(null);
    }
  }

  function newChat() {
    setSelectedId(null);
    setChat(null);
    setGenerations([]);
    setSignedUrl(null);
    setSituation("");
    setAmount("");
    setCurrency("USD");
    setDays("");
    setTone("neutral");
    setTitleDraft("");
    setError(null);
    setExtractionStatus(null);
  }

  async function createBlankChat(): Promise<Chat | null> {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      setError(`Failed to create chat (${res.status})`);
      return null;
    }
    const json = await res.json();
    return json.chat as Chat;
  }

  async function uploadInvoice(chatId: string, file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("provider", provider);
    setUploadBusy(true);
    setError(null);
    setExtractionStatus(`Uploading ${file.name}…`);
    try {
      const res = await fetch(`/api/chats/${chatId}/invoice`, {
        method: "PUT",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `Upload failed (${res.status})`);
        return null;
      }
      setExtractionStatus(null);
      setSidebarRefreshKey((k) => k + 1);
      return json as { chat: Chat; extracted: ExtractedInvoice | null; warnings: string[] };
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return null;
    } finally {
      setUploadBusy(false);
    }
  }

  async function emptyStateUpload(file: File) {
    setError(null);
    const created = await createBlankChat();
    if (!created) return;
    setSelectedId(created.id);
    const result = await uploadInvoice(created.id, file);
    if (!result) return;
    await loadChat(created.id);
  }

  async function replaceInvoiceForCurrent(file: File) {
    if (!chat) return;
    if (chat.invoice_storage_path && !window.confirm("Replace the attached invoice?")) return;
    const result = await uploadInvoice(chat.id, file);
    if (!result) return;
    await loadChat(chat.id);
  }

  async function removeInvoice() {
    if (!chat) return;
    setUploadBusy(true);
    try {
      const res = await fetch(`/api/chats/${chat.id}/invoice`, { method: "DELETE" });
      if (!res.ok) {
        setError(`Failed to remove invoice (${res.status})`);
        return;
      }
      const json = await res.json();
      setChat(json.chat as Chat);
      setSignedUrl(null);
      setSidebarRefreshKey((k) => k + 1);
    } finally {
      setUploadBusy(false);
    }
  }

  async function generate(override?: Partial<ExtractedSituation>) {
    setBusy(true);
    setError(null);
    try {
      let chatId = chat?.id;
      if (!chatId) {
        const created = await createBlankChat();
        if (!created) return;
        chatId = created.id;
        setSelectedId(chatId);
      }
      const body: DraftRequest = {
        situation,
        user_tone_preference: tone,
        provider,
      };
      const amt = Number(amount);
      if (amount && Number.isFinite(amt)) {
        body.amount = { value: amt, currency: currency || "USD" };
      }
      const dn = Number(days);
      if (days && Number.isFinite(dn)) {
        body.days_overdue = Math.max(0, Math.trunc(dn));
      }
      if (override) body.override_extraction = override;

      const res = await fetch(`/api/chats/${chatId}/generations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `Request failed (${res.status})`);
        return;
      }
      const gen = json.generation as ChatGeneration;
      setGenerations((prev) => [gen, ...prev]);
      setSidebarRefreshKey((k) => k + 1);
      await loadChat(chatId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveTitle() {
    if (!chat) return;
    const next = titleDraft.trim() || "Untitled chat";
    if (next === chat.title) return;
    const res = await fetch(`/api/chats/${chat.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: next }),
    });
    if (res.ok) {
      const json = await res.json();
      setChat(json.chat as Chat);
      setSidebarRefreshKey((k) => k + 1);
    }
  }

  const canSubmit = situation.trim().length >= 10 && !busy && !uploadBusy;
  const submitLabel = busy
    ? "Drafting"
    : generations.length > 0
      ? "Regenerate"
      : "Draft my chase";

  return (
    <div className="flex min-h-screen w-full">
      <ChatsSidebar
        selectedId={selectedId}
        refreshKey={sidebarRefreshKey}
        onSelect={selectChatId}
        onNew={newChat}
        onDeleted={(id) => {
          if (id === selectedId) newChat();
        }}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-paper/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open chats"
              className="rounded-full p-1.5 text-ink-muted hover:bg-paper-deep hover:text-ink md:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="min-w-0">
              {chat ? (
                <InlineTitle
                  value={titleDraft}
                  onChange={setTitleDraft}
                  onCommit={saveTitle}
                  hasInvoice={!!chat.invoice_storage_path}
                />
              ) : (
                <p className="font-display text-[17px] font-medium leading-tight">
                  Invoice chaser
                </p>
              )}
              <p className="postmark text-ink-muted">
                {chat ? "chat" : "select or start a new chat"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ProviderToggle value={provider} onChange={setProvider} />
            <AuthButton
              initialUser={user}
              onAuthChange={setUser}
              signInOpen={signInOpen}
              onSignInOpenChange={setSignInOpen}
            />
          </div>
        </header>

        <main className="ledger-scroll flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-40 sm:pt-10">
            {!chat && !loadingChat && (
              <SignedInEmptyState
                onUpload={emptyStateUpload}
                onNewBlank={async () => {
                  const created = await createBlankChat();
                  if (!created) return;
                  setSidebarRefreshKey((k) => k + 1);
                  setSelectedId(created.id);
                }}
                disabled={uploadBusy}
                busy={uploadBusy}
              />
            )}

            {chat && (
              <div className="space-y-5">
                {chat.invoice_storage_path ? (
                  <ChatInvoiceCard
                    chat={chat}
                    signedUrl={signedUrl}
                    busy={uploadBusy}
                    onReplace={(file) => void replaceInvoiceForCurrent(file)}
                    onRemove={() => void removeInvoice()}
                  />
                ) : (
                  <FilePickDropzone
                    onFile={(file) => void replaceInvoiceForCurrent(file)}
                    busy={uploadBusy}
                  />
                )}

                {extractionStatus && (
                  <p className="text-center text-[12px] italic text-ink-muted">
                    {extractionStatus}
                  </p>
                )}

                {error && (
                  <div className="mx-auto max-w-xl rounded-2xl border border-crimson/30 bg-crimson/5 p-4 text-sm text-crimson">
                    <p className="postmark mb-1">Something went wrong</p>
                    <p>{error}</p>
                  </div>
                )}

                {busy && (
                  <div className="space-y-5">
                    <SystemLine>drafting your chase…</SystemLine>
                    <ChatBubble
                      variant="incoming"
                      body={situation || "…"}
                      dayLabel="YOUR SITUATION"
                    />
                    <ResultSkeleton />
                  </div>
                )}

                {generations.length > 0 && !busy && (
                  <>
                    <SystemLine>
                      {generations.length === 1
                        ? "1 draft so far"
                        : `${generations.length} drafts — newest first`}
                    </SystemLine>
                    <GenerationHistory
                      generations={generations}
                      busy={busy}
                      onRegenerate={(override) => generate(override)}
                    />
                  </>
                )}

                {generations.length === 0 && !busy && (
                  <p className="text-center text-[12.5px] italic text-ink-muted">
                    Describe the situation below, then click &ldquo;Draft my chase&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>
        </main>

        <Composer
          situation={situation}
          onSituation={setSituation}
          amount={amount}
          onAmount={setAmount}
          currency={currency}
          onCurrency={setCurrency}
          days={days}
          onDays={setDays}
          tone={tone}
          onTone={setTone}
          busy={busy}
          canSubmit={canSubmit}
          submitLabel={submitLabel}
          onSubmit={() => generate()}
          placeholder={PLACEHOLDER}
          provider={provider}
          hint={
            situation.trim().length < 10
              ? "A few sentences of context."
              : generations.length > 0
                ? "Edit and regenerate to add a new draft."
                : "Ready."
          }
        />
      </div>
    </div>
  );
}

function SignedInEmptyState({
  onUpload,
  onNewBlank,
  disabled,
  busy,
}: {
  onUpload: (file: File) => void;
  onNewBlank: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  return (
    <div className="reveal-stagger mx-auto max-w-xl py-10 text-center sm:py-14">
      <p className="postmark mb-6 text-ink-muted">invoice chaser</p>
      <h1 className="font-display text-[40px] leading-[1.05] tracking-tight sm:text-[52px]">
        Start a new <em className="font-display italic text-terracotta">chat</em>.
      </h1>
      <p className="mx-auto mt-5 max-w-md text-[14.5px] leading-relaxed text-ink-muted">
        Drop an invoice PDF to attach it, or skip ahead and just describe the situation.
      </p>
      <div className="mt-8 space-y-3 text-left">
        <FilePickDropzone onFile={onUpload} busy={busy} hint="Dropping a PDF starts a new chat with the extracted fields filled in." />
        <ExampleInvoices onPick={onUpload} disabled={disabled} />
      </div>
      <div className="mt-6">
        <button
          type="button"
          onClick={onNewBlank}
          disabled={disabled}
          className="btn-press text-[12.5px] text-ink underline-offset-2 transition-all hover:underline disabled:opacity-50"
        >
          Or start a blank chat without a PDF →
        </button>
      </div>
    </div>
  );
}

function FilePickDropzone({
  onFile,
  busy,
  hint,
}: {
  onFile: (file: File) => void;
  busy: boolean;
  hint?: string;
}) {
  const [drag, setDrag] = useState(false);

  function pick() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      onFile(file);
    };
    input.click();
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    )
      return;
    onFile(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!drag) setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      onClick={pick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") pick();
      }}
      className={cn(
        "cursor-pointer rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors",
        drag
          ? "border-terracotta bg-terracotta/5"
          : "border-line hover:border-ink/40 hover:bg-paper-lift/60",
        busy && "cursor-wait opacity-70",
      )}
    >
      <div className="flex items-center justify-center gap-2 text-[13px] text-ink">
        {busy ? (
          <Loader2 className="size-4 animate-spin text-terracotta" />
        ) : (
          <Paperclip className="size-4 text-ink" />
        )}
        <span className="font-medium">
          {busy ? "Uploading…" : "Attach an invoice PDF"}
        </span>
      </div>
      <p className="postmark mt-1 text-ink-muted">
        {hint ?? "pdf · up to 5 mb · click or drag"}
      </p>
    </div>
  );
}

function InlineTitle({
  value,
  onChange,
  onCommit,
  hasInvoice,
}: {
  value: string;
  onChange: (v: string) => void;
  onCommit: () => void;
  hasInvoice: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="min-w-0 truncate border-0 bg-transparent p-0 font-display text-[17px] font-medium leading-tight text-ink outline-none focus:ring-0"
      />
      {hasInvoice && <Paperclip className="size-3 shrink-0 text-ink-muted" aria-hidden />}
      <Pencil className="size-3 shrink-0 text-ink-muted" aria-hidden />
    </div>
  );
}

function AnonApp({
  signInOpen,
  setSignInOpen,
  setUser,
}: {
  signInOpen: boolean;
  setSignInOpen: (v: boolean) => void;
  setUser: (u: User | null) => void;
}) {
  const [situation, setSituation] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [days, setDays] = useState("");
  const [tone, setTone] = useState<Tone>("neutral");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DraftResponse | null>(null);
  const [extractedInvoice, setExtractedInvoice] = useState<ExtractedInvoice | null>(null);
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [extractionStatus, setExtractionStatus] = useState<string | null>(null);
  const [provider, setProvider] = useProvider();

  const handleExtraction = useCallback(
    (response: ExtractionApiResponse, file: { name: string; size: number }) => {
      setExtractionWarnings(response.extraction_warnings ?? []);
      if (!response.fields) {
        setExtractedInvoice(null);
        setExtractionStatus(`${file.name} — no text found. Type the situation below.`);
        return;
      }
      setExtractedInvoice(response.fields);
      setExtractionStatus(`${file.name} — review the extracted fields below.`);
    },
    [],
  );

  function applyExtraction(fields: ExtractedInvoice) {
    if (fields.total != null) setAmount(String(fields.total));
    if (fields.currency) setCurrency(fields.currency);
    if (fields.due_date) {
      const ms = Date.parse(fields.due_date);
      if (!Number.isNaN(ms)) {
        const today = Date.now();
        const daysOverdue = Math.max(
          0,
          Math.floor((today - ms) / (1000 * 60 * 60 * 24)),
        );
        setDays(String(daysOverdue));
      }
    }
    const client = fields.client.name ?? "the client";
    const totalStr =
      fields.total != null
        ? `${fields.currency ?? ""} ${fields.total.toLocaleString()}`.trim()
        : "the outstanding amount";
    const dueStr = fields.due_date ?? "the due date";
    const invStr = fields.invoice_number ? `Invoice #${fields.invoice_number}` : "The invoice";
    const seed = `${invStr} to ${client} for ${totalStr}, due ${dueStr}. [Add context about prior correspondence]`;
    setSituation((prev) => (prev.trim().length > 0 ? prev : seed));
    setExtractedInvoice(null);
    setExtractionStatus(null);
  }

  async function loadExampleFile(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("provider", provider);
    setExtractionStatus(`Reading ${file.name}…`);
    try {
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `Request failed (${res.status})`);
        setExtractionStatus(null);
        return;
      }
      handleExtraction(json as ExtractionApiResponse, { name: file.name, size: file.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setExtractionStatus(null);
    }
  }

  async function generate(override?: Partial<ExtractedSituation>) {
    setBusy(true);
    setError(null);
    if (!override) setResult(null);
    try {
      const body: DraftRequest = {
        situation,
        user_tone_preference: tone,
        provider,
      };
      const amt = Number(amount);
      if (amount && Number.isFinite(amt)) {
        body.amount = { value: amt, currency: currency || "USD" };
      }
      const dn = Number(days);
      if (days && Number.isFinite(dn)) {
        body.days_overdue = Math.max(0, Math.trunc(dn));
      }
      if (override) body.override_extraction = override;

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `Request failed (${res.status})`);
        return;
      }
      setResult(json as DraftResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = situation.trim().length >= 10 && !busy;
  const hint =
    situation.trim().length < 10
      ? "A few sentences of context."
      : "Sign in afterwards to save it.";
  const showEmptyState =
    !extractedInvoice &&
    !extractionStatus &&
    situation.trim().length === 0 &&
    !result &&
    !busy &&
    !error;

  return (
    <div className="flex min-h-screen w-full">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-paper/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="min-w-0">
            <p className="font-display text-[17px] font-medium leading-tight">
              Invoice chaser
            </p>
            <p className="postmark text-ink-muted">try it out · sign in to save</p>
          </div>
          <div className="flex items-center gap-3">
            <ProviderToggle value={provider} onChange={setProvider} />
            <AuthButton
              initialUser={null}
              onAuthChange={setUser}
              signInOpen={signInOpen}
              onSignInOpenChange={setSignInOpen}
            />
          </div>
        </header>

        <main className="ledger-scroll flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-40 sm:pt-10">
            {showEmptyState && (
              <div className="reveal-stagger mx-auto max-w-xl py-10 text-center sm:py-14">
                <p className="postmark mb-6 text-ink-muted">invoice chaser · v1</p>
                <h1 className="font-display text-[34px] leading-[1.05] tracking-tight sm:text-[56px]">
                  The unpaid invoice{" "}
                  <em className="font-display italic text-terracotta">deserves</em> a reply.
                </h1>
                <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-ink-muted">
                  Paste the situation. We&apos;ll pick the right tier, draft the email worth sending,
                  and line up the follow-ups if they ghost.
                </p>
                <div className="mt-8 space-y-3 text-left">
                  <InvoiceDropzone onExtracted={handleExtraction} provider={provider} />
                  <ExampleInvoices onPick={loadExampleFile} disabled={busy} />
                </div>
              </div>
            )}

            {extractionStatus && !extractedInvoice && (
              <p className="mb-3 text-center text-[12px] italic text-ink-muted">
                {extractionStatus}
              </p>
            )}

            {extractedInvoice && (
              <div className="mb-5">
                <ExtractedFieldsPreview fields={extractedInvoice} onConfirm={applyExtraction} />
              </div>
            )}

            {!extractedInvoice && extractionWarnings.length > 0 && !result && (
              <div className="mb-5 rounded-2xl border border-amber-ink/30 bg-amber-ink/10 p-3 text-[12.5px] text-ink">
                <p className="postmark mb-1 text-amber-ink">heads up</p>
                <ul className="ml-5 list-disc space-y-0.5">
                  {extractionWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {situation.trim().length > 0 && !result && !busy && (
              <div className="thread-stagger flex flex-col gap-5">
                <SystemLine>draft preview</SystemLine>
                <ChatBubble
                  variant="incoming"
                  body={situation}
                  dayLabel="YOUR SITUATION"
                />
              </div>
            )}

            {busy && !result && (
              <div className="space-y-5">
                <SystemLine>drafting your chase…</SystemLine>
                <ChatBubble
                  variant="incoming"
                  body={situation || "…"}
                  dayLabel="YOUR SITUATION"
                />
                <ResultSkeleton />
              </div>
            )}

            {error && (
              <div className="mx-auto max-w-xl rounded-2xl border border-crimson/30 bg-crimson/5 p-4 text-sm text-crimson">
                <p className="postmark mb-1">Something went wrong</p>
                <p>{error}</p>
              </div>
            )}

            {result && (
              <div className="space-y-5">
                <ChatBubble
                  variant="incoming"
                  body={situation}
                  dayLabel="YOUR SITUATION"
                />
                <SaveCtaBanner onSignIn={() => setSignInOpen(true)} />
                <DraftResult
                  result={result}
                  onRegenerate={(override) => generate(override)}
                  busy={busy}
                />
              </div>
            )}
          </div>
        </main>

        <Composer
          situation={situation}
          onSituation={setSituation}
          amount={amount}
          onAmount={setAmount}
          currency={currency}
          onCurrency={setCurrency}
          days={days}
          onDays={setDays}
          tone={tone}
          onTone={setTone}
          busy={busy}
          canSubmit={canSubmit}
          submitLabel={busy ? "Drafting" : "Draft my chase"}
          onSubmit={() => generate()}
          placeholder={PLACEHOLDER}
          provider={provider}
          hint={hint}
        />
      </div>
    </div>
  );
}
