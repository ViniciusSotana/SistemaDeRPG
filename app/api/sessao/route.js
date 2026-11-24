import { cookies } from "next/headers";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

function lerConfig() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "config.json"), "utf8"));
}

export async function GET() {
  const valor = cookies().get("sessao")?.value;
  if (!valor) return Response.json({ quem: null });
  if (valor === "mestre") return Response.json({ quem: "mestre", nome: "Mestre" });
  const j = lerConfig().jogadores.find((x) => x.id === valor);
  return Response.json(j ? { quem: j.id, nome: j.nome } : { quem: null });
}

export async function POST(req) {
  const { quem, pin } = await req.json();
  const cfg = lerConfig();
  if (quem === "mestre") {
    if (String(pin) !== String(cfg.mestrePin)) {
      return Response.json({ erro: "PIN incorreto" }, { status: 401 });
    }
  } else if (!cfg.jogadores.some((j) => j.id === quem)) {
    return Response.json({ erro: "Jogador desconhecido" }, { status: 400 });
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
