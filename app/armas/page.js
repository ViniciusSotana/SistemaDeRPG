"use client";
// As armas agora ficam em Itens (categoria "Arma"). Esta rota só redireciona links antigos.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Armas() {
  const router = useRouter();
  useEffect(() => { router.replace("/itens"); }, [router]);
  return <main className="centro"><p className="suave">Abrindo Itens…</p></main>;
}
