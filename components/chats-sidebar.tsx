"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Paperclip, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatSummary } from "@/lib/schema";

interface Props {
  selectedId: string | null;
  refreshKey: number;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDeleted: (id: string) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function ChatsSidebar({
  selectedId,
  refreshKey,
  onSelect,
  onNew,
  onDeleted,
  mobileOpen,
  onMobileClose,
}: Props) {
  const [items, setItems] = useState<ChatSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/chats");
        if (!res.ok) {
          if (!cancelled) {
            setItems([]);
            setLoaded(true);
          }
          return;
        }
        const json = await res.json();
        if (cancelled) return;
        setItems((json.chats as ChatSummary[]) ?? []);
        setLoaded(true);
      } catch {
        if (!cancelled) {
          setItems([]);
          setLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  function selectRow(id: string) {
    onSelect(id);
    onMobileClose();
  }

  function handleNew() {
    onNew();
    onMobileClose();
  }

  async function remove(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!window.confirm("Delete this chat? The attached invoice will also be removed.")) return;
    const res = await fetch(`/api/chats/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setItems((prev) => prev.filter((x) => x.id !== id));
    onDeleted(id);
  }

  return (
    <>
      <div
        aria-hidden
        onClick={onMobileClose}
        className={cn(
          "fixed inset-0 z-30 bg-ink/50 backdrop-blur-sm transition-opacity md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        className={cn(
          "sticky top-0 hidden h-screen w-11 shrink-0 flex-col items-center self-start border-r border-line bg-paper py-4 torn-edge-right",
          collapsed ? "md:flex" : "md:hidden",
        )}
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand sidebar"
          className="rounded-full p-1.5 text-ink-muted hover:bg-paper-deep hover:text-ink"
        >
          <ChevronRight className="size-4" />
        </button>
      </aside>

      <aside
        className={cn(
          "flex h-screen flex-col border-r border-line bg-paper torn-edge-right",
          "fixed inset-y-0 left-0 z-40 w-[86%] max-w-xs shadow-[0_24px_80px_-20px_rgba(26,23,20,0.6)] transition-transform duration-300 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:sticky md:top-0 md:z-auto md:w-72 md:max-w-none md:shrink-0 md:self-start md:translate-x-0 md:shadow-none md:transition-none",
          collapsed && "md:hidden",
        )}
      >
        <div className="border-b border-line-soft px-4 pt-5 pb-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="postmark text-ink-muted">invoice chaser</p>
              <h2 className="font-display text-[19px] leading-tight">Chats</h2>
            </div>

            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close sidebar"
              className="rounded-full p-1.5 text-ink-muted hover:bg-paper-deep hover:text-ink md:hidden"
            >
              <X className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden rounded-full p-1.5 text-ink-muted hover:bg-paper-deep hover:text-ink md:inline-flex"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNew}
            className="btn-press group flex w-full items-center gap-2 rounded-full border border-line bg-paper-lift px-3.5 py-2 text-left text-[13px] font-medium text-ink transition-all duration-200 hover:-translate-y-px hover:border-ink hover:bg-ink hover:text-paper hover:shadow-[0_10px_24px_-14px_rgba(26,23,20,0.5)]"
          >
            <Plus className="size-3.5 transition-transform duration-300 group-hover:rotate-90" />
            New chat
          </button>
        </div>

        <div className="ledger-scroll flex-1 overflow-y-auto px-2 py-3">
          {!loaded && items.length === 0 ? (
            <p className="px-3 py-4 text-[12px] italic text-ink-muted">Loading…</p>
          ) : items.length === 0 ? (
            <div className="px-3 py-6 text-[12.5px] text-ink-muted">
              <p className="italic leading-relaxed">
                No chats yet. Start one — drop an invoice or describe a situation.
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => selectRow(item.id)}
                    className={cn(
                      "list-slide group flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left",
                      selectedId === item.id
                        ? "bg-paper-deep text-ink"
                        : "text-ink-muted hover:bg-paper-deep/60 hover:text-ink",
                    )}
                  >
                    <div className="mt-1 flex size-1.5 shrink-0 items-center justify-center">
                      <span
                        className={cn(
                          "size-1.5 rounded-full transition-colors",
                          selectedId === item.id
                            ? "bg-terracotta"
                            : "bg-line group-hover:bg-ink-muted",
                        )}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {item.title}
                        </p>
                        {item.has_invoice && (
                          <Paperclip className="size-3 shrink-0 text-ink-muted" />
                        )}
                      </div>
                      <p className="postmark mt-0.5 truncate text-ink-muted">
                        {relativeTime(item.updated_at)}
                      </p>
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => remove(item.id, e)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          remove(item.id, e as unknown as React.MouseEvent);
                        }
                      }}
                      className="mt-1 rounded p-1 text-ink-muted hover:text-crimson md:invisible md:group-hover:visible"
                      aria-label="Delete chat"
                    >
                      <Trash2 className="size-3.5" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffSec = Math.max(1, Math.round((now - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 30) return `${diffD}d ago`;
  return new Date(iso).toLocaleDateString();
}
