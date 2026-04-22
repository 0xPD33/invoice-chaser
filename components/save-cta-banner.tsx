"use client";

import { Bookmark } from "lucide-react";

interface Props {
  onSignIn: () => void;
}

export function SaveCtaBanner({ onSignIn }: Props) {
  return (
    <div className="flex justify-center">
      <div className="flex items-center gap-3 rounded-full border border-line bg-paper-lift px-4 py-2 text-[12px]">
        <Bookmark className="size-3.5 text-terracotta" />
        <span className="text-ink-muted">
          Want this thread saved for later?
        </span>
        <button
          type="button"
          onClick={onSignIn}
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Sign in →
        </button>
      </div>
    </div>
  );
}
