// /api/magias — lista de magias do SRD 5.1 (truques ao 5º círculo) + magias personalizadas do mestre.
// Texto das magias: System Reference Document 5.1, da Wizards of the Coast, licenciado em CC-BY-4.0.
import fs from "fs";
import path from "path";
import { sessaoAtual, lerDados, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

let srd = null; // lido uma vez e guardado na memória
function lerSrd() {
  if (!srd) srd = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "magias-srd.json"), "utf8"));
  return srd;
}

export async function GET() {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);
  const extras = lerDados("magias", []).map((m) => ({ ...m, personalizada: true }));
  return Response.json([...lerSrd(), ...extras]);
}
