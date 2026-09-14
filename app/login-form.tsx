"use client";

import { useEffect, useState } from "react";
import { LockKeyhole, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginForm({ configured }: { configured: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    fetch("/api/auth/logout", { method: "POST", keepalive: true }).catch(() => undefined);
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
    if (response.ok) window.location.replace("/?access=granted");
    else { setError(response.status === 503 ? "Falta configurar el acceso privado en Netlify." : "Contraseña incorrecta."); setLoading(false); }
  }
  return <main className="grid min-h-screen place-items-center px-4 text-foreground">
    <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border bg-card/90 p-7 shadow-2xl">
      <img src="/pixly-logo.png" alt="Pixly" className="mx-auto size-16" />
      <h1 className="mt-4 text-center text-2xl font-semibold">pixly <span className="text-cyan-300">/ scout</span></h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">Acceso privado al explorador comercial</p>
      {configured ? <><label className="mt-6 block text-sm">Contraseña</label><Input className="mt-2" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} autoFocus /><Button className="mt-4 w-full" disabled={loading || !password}>{loading?<Loader2 className="animate-spin"/>:<LockKeyhole/>}Ingresar</Button></> : <p className="mt-6 rounded-xl border border-amber-300/30 bg-amber-300/5 p-3 text-sm text-amber-200">Configura PIXLY_SCOUT_PASSWORD y PIXLY_SCOUT_SESSION_SECRET en Netlify.</p>}
      {error && <p className="mt-3 text-sm text-pink-400">{error}</p>}
    </form>
  </main>;
}
