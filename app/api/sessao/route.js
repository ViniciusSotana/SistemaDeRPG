import { cookies } from "next/headers";
import { lerConfig, lerJson, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

export async function GET() {
  const valor = cookies().get("sessao")?.value;
  if (!valor) return Response.json({ quem: null });
  if (valor === "mestre") return Response.json({ quem: "mestre", nome: "Mestre" });
  const j = lerConfig().jogadores.find((x) => x.id === valor);
  return Response.json(j ? { quem: j.id, nome: j.nome } : { quem: null });
}

export async function POST(req) {
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);
  const { quem, pin } = corpo;
  const cfg = lerConfig();
  if (quem === "mestre") {
    if (String(pin) !== String(cfg.mestrePin)) {
      return erro("PIN incorreto", 401);
    }
  } else if (!cfg.jogadores.some((j) => j.id === quem)) {
    return erro("Jogador desconhecido", 400);
  }
  cookies().set("sessao", quem, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  cookies().delete("sessao");
  return Response.json({ ok: true });
}
