// /api/srd/equipamentos — busca offline no catálogo SRD 5.1 (armas, armaduras, equipamentos).
import fs from "fs";
import path from "path";
import { sessaoAtual, erro } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

let cache = null;
const ler = () => {
  if (!cache) cache = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "equipamentos-srd.json"), "utf8"));
  return cache;
};
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function GET(req) {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);
  const { searchParams } = new URL(req.url);
  const q = semAcento(searchParams.get("q") || "").trim();
  const cat = searchParams.get("categoria") || "";
  const limite = Math.min(100, Math.max(1, Number(searchParams.get("limite")) || 40));

  const lista = ler().filter((i) =>
    (!cat || i.categoria === cat) &&
    (!q || semAcento(`${i.nome} ${i.nomeEn || ""} ${i.subcategoria || ""} ${i.propriedades || ""}`).includes(q))
  );
  return Response.json(lista.slice(0, limite));
}
