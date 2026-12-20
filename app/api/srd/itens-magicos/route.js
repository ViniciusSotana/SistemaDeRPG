// /api/srd/itens-magicos — busca offline no catálogo SRD 5.1 de itens mágicos.
import fs from "fs";
import path from "path";
import { sessaoAtual, erro } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

let cache = null;
const ler = () => {
  if (!cache) cache = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "itens-magicos-srd.json"), "utf8"));
  return cache;
};
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function GET(req) {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);
  const { searchParams } = new URL(req.url);
  const q = semAcento(searchParams.get("q") || "").trim();
  const rar = searchParams.get("raridade") || "";
  const limite = Math.min(100, Math.max(1, Number(searchParams.get("limite")) || 40));

  const lista = ler().filter((i) =>
    (!rar || i.raridade === rar) &&
    (!q || semAcento(`${i.nome} ${i.nomeEn || ""} ${i.categoria || ""} ${i.descricao || ""}`).includes(q))
  );
  return Response.json(lista.slice(0, limite));
}
