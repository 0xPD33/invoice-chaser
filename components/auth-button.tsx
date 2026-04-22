"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SignInDialog } from "@/components/sign-in-dialog";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

interface Props {
  initialUser: User | null;
  onAuthChange?: (user: User | null) => void;
  signInOpen?: boolean;
  onSignInOpenChange?: (open: boolean) => void;
}

export function AuthButton({
  initialUser,
  onAuthChange,
  signInOpen,
  onSignInOpenChange,
}: Props) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = signInOpen !== undefined;
  const open = isControlled ? signInOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (isControlled) onSignInOpenChange?.(next);
    else setInternalOpen(next);
  };

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser(next);
      onAuthChange?.(next);
    });
    return () => data.subscription.unsubscribe();
  }, [onAuthChange]);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    onAuthChange?.(null);
  }

  if (!user) {
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Sign in
        </Button>
        <SignInDialog open={open} onOpenChange={setOpen} />
      </>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="sm" className="text-xs">
            {user.email}
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={signOut}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
