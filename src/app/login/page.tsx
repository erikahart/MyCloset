"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandMark, Field, btnPrimary, inp } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: name || null }, emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (!data.session) { setInfo("Check your email to confirm your account, then sign in."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      router.push("/today");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2 font-display text-2xl"><BrandMark size={36} /> My Closet</div>
        <h1 className="font-display text-3xl">{mode === "signin" ? "Welcome back" : "Set up your closet"}</h1>
        <p className="mt-1 text-sm text-ink-muted">{mode === "signin" ? "Sign in to your closet." : "Got an invite? Sign up with the email you were invited with."}</p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === "signup" && <Field label="Your name"><input className={inp} value={name} onChange={(e) => setName(e.target.value)} /></Field>}
          <Field label="Email"><input className={inp} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          <Field label="Password"><input className={inp} type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></Field>
          {error && <p className="rounded-lg bg-ember-tint px-3 py-2 text-sm text-ember">{error}</p>}
          {info && <p className="rounded-lg bg-sage-tint px-3 py-2 text-sm text-sage">{info}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
            {busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); setInfo(null); }}
          className="mt-4 text-sm text-ink-muted underline underline-offset-4 hover:text-ink">
          {mode === "signin" ? "Invited? Create your closet" : "Already set up? Sign in"}
        </button>
      </div>
    </main>
  );
}
