// /api/eventos — conexão que fica aberta (Server-Sent Events).
// O servidor manda uma mensagem sempre que algo muda; o navegador então recarrega só o que precisa.
// As mensagens não carregam dados secretos: dizem só "a coleção X mudou" ou "Y foi revelado".
import { assinar, eventosDepois, seqAtual, sessaoAtual, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req) {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);

  // Consulta rápida (sem conexão contínua): /api/eventos?depois=N devolve o que mudou desde o evento N.
  // Sem número, só informa o número atual. Usada quando a conexão contínua não chega (ex.: túnel rápido do Cloudflare).
  const consulta = new URL(req.url).searchParams.get("depois");
  if (consulta !== null) {
    const n = consulta === "" ? null : Number(consulta);
    const resposta = n === null || Number.isNaN(n) ? { seq: seqAtual(), eventos: [] } : eventosDepois(n);
    return Response.json(resposta, { headers: { "Cache-Control": "no-store" } });
  }

  const codificar = new TextEncoder();
  let encerrar = () => {};

  const fluxo = new ReadableStream({
    start(canal) {
      const enviar = (texto) => {
        try { canal.enqueue(codificar.encode(texto)); } catch { encerrar(); }
      };
      enviar("retry: 3000\n\n");
      enviar(`data: ${JSON.stringify({ tipo: "vivo", seq: seqAtual() })}\n\n`);
      const sair = assinar((ev) => enviar(`data: ${JSON.stringify(ev)}\n\n`));
      // Sinal de vida a cada 8 s: o navegador percebe se a conexão contínua está chegando de verdade.
      const ping = setInterval(() => enviar(`data: ${JSON.stringify({ tipo: "vivo", seq: seqAtual() })}\n\n`), 8000);
      encerrar = () => { sair(); clearInterval(ping); };
      req.signal.addEventListener("abort", () => {
        encerrar();
        try { canal.close(); } catch {}
      });
    },
    cancel() { encerrar(); },
  });

  return new Response(fluxo, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
