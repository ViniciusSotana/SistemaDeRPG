// /api/magias — lista de magias do SRD 5.1 (truques ao 9º círculo) + magias de subclasse + personalizadas.
import fs from "fs";
import path from "path";
import { sessaoAtual, lerDados, erro } from "../../../lib/servidor";
import { MAGIAS_EXTRAS_SUBCLASSE } from "../../../lib/subclasses";

export const dynamic = "force-dynamic";

let srd = null;
function lerSrd() {
  if (!srd) {
    const base = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "magias-srd.json"), "utf8"));
    const ids = new Set(base.map((m) => m.id));
    const extrasSub = MAGIAS_EXTRAS_SUBCLASSE.filter((m) => !ids.has(m.id));
    srd = [...base, ...extrasSub].sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, "pt-BR"));
  }
  return srd;
}

export async function GET() {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);
  const extras = lerDados("magias", []).map((m) => ({ ...m, personalizada: true }));
  return Response.json([...lerSrd(), ...extras]);
}
