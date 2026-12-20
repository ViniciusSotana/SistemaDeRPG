"use client";
// Contexto global de sessão: busca /api/sessao uma única vez e compartilha
// com BarraTopo, NavInferior, Avisos, AudioProvider, LogRolagens e páginas.
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const SessaoContext = createContext({
  sessao: null,
  carregando: true,
  jogadores: [],
  entrar: async () => {},
  sair: async () => {},
  recarregar: async () => {},
});

export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [jogadores, setJogadores] = useState([]);

  const recarregar = useCallback(async () => {
    try {
      const [s, j] = await Promise.all([
        fetch("/api/sessao", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { quem: null })),
        fetch("/api/jogadores", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
      ]);
      setSessao(s?.quem ? { ...s, mestre: s.quem === "mestre" } : null);
      if (Array.isArray(j)) setJogadores(j);
    } catch {
      setSessao(null);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);

  const entrar = useCallback(async (quem, pin) => {
    const r = await fetch("/api/sessao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quem, pin }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erro || "Não foi possível entrar");
    await recarregar();
  }, [recarregar]);

  const sair = useCallback(async () => {
    await fetch("/api/sessao", { method: "DELETE" });
    setSessao(null);
  }, []);

  return (
    <SessaoContext.Provider value={{ sessao, carregando, jogadores, entrar, sair, recarregar }}>
      {children}
    </SessaoContext.Provider>
  );
}

export function useSessaoContext() {
  return useContext(SessaoContext);
}
