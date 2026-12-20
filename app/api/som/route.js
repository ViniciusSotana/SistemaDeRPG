// /api/som — Catálogo curado (15 Músicas + 15 Camadas de Fundo/Ambiente + 29 Melhores SFX)
// com personalização persistente: ocultar/excluir, renomear, reordenar e restaurar padrões.
import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const FAIXAS_BASE = [
  // ---- 15 MÚSICAS (MP3 — Incompetech CC-BY 4.0) ----
  { id: "mus-batalha-epica", nome: "Batalha Épica", tipo: "loop", categoria: "musica", icone: "combate", url: "/sons/musica-batalha-epica.mp3" },
  { id: "mus-batalha-orquestral", nome: "Combate Orquestral", tipo: "loop", categoria: "musica", icone: "combate", url: "/sons/musica-batalha-orquestral.mp3" },
  { id: "mus-chefe-cruzada", nome: "Chefe / Marcha", tipo: "loop", categoria: "musica", icone: "combate", url: "/sons/musica-chefe-cruzada.mp3" },
  { id: "mus-orgao-gotico", nome: "Órgão Gótico", tipo: "loop", categoria: "musica", icone: "som", url: "/sons/musica-orgao-gotico.mp3" },
  { id: "mus-danca-macabra", nome: "Dança Macabra", tipo: "loop", categoria: "musica", icone: "morte", url: "/sons/musica-danca-macabra.mp3" },
  { id: "mus-horror-crianca", nome: "Horror Sombrio", tipo: "loop", categoria: "musica", icone: "morte", url: "/sons/musica-horror-crianca.mp3" },
  { id: "mus-horror-pavor", nome: "Pavor & Tensão", tipo: "loop", categoria: "musica", icone: "amedrontado", url: "/sons/musica-horror-pavor.mp3" },
  { id: "mus-masmorra-sombria", nome: "Masmorra Opressiva", tipo: "loop", categoria: "musica", icone: "nevoa", url: "/sons/musica-masmorra-sombria.mp3" },
  { id: "mus-corredor-escuro", nome: "Corredor Escuro", tipo: "loop", categoria: "musica", icone: "nevoa", url: "/sons/musica-corredor-escuro.mp3" },
  { id: "mus-horror-classico", nome: "Horror Clássico", tipo: "loop", categoria: "musica", icone: "morte", url: "/sons/musica-horror-classico.mp3" },
  { id: "mus-ritual-sombras", nome: "Ritual das Sombras", tipo: "loop", categoria: "musica", icone: "magia", url: "/sons/musica-ritual-sombras.mp3" },
  { id: "mus-taverna-medieval", nome: "Taverna Medieval", tipo: "loop", categoria: "musica", icone: "grupo", url: "/sons/musica-taverna-medieval.mp3" },
  { id: "mus-alaude-calmo", nome: "Alaúde Tranquilo", tipo: "loop", categoria: "musica", icone: "descansoCurto", url: "/sons/musica-alaude-calmo.mp3" },
  { id: "mus-conto-meia-noite", nome: "Conto da Meia-Noite", tipo: "loop", categoria: "musica", icone: "descansoLongo", url: "/sons/musica-conto-meia-noite.mp3" },
  { id: "mus-senhor-terras", nome: "Senhor das Terras", tipo: "loop", categoria: "musica", icone: "local", url: "/sons/musica-senhor-das-terras.mp3" },

  // ---- 15 CAMADAS DE FUNDO / AMBIENTES (LOOP) ----
  { id: "amb-chuva", nome: "Chuva Pesada", tipo: "loop", categoria: "ambiente", icone: "nevoa", url: "/sons/amb-chuva-forte.ogg" },
  { id: "amb-chuva-telhado", nome: "Chuva no Telhado", tipo: "loop", categoria: "ambiente", icone: "nevoa", url: "/sons/amb-chuva-telhado.ogg" },
  { id: "amb-chuva-leve", nome: "Chuva Leve", tipo: "loop", categoria: "ambiente", icone: "nevoa", url: "/sons/amb-chuva-leve.ogg" },
  { id: "amb-tempestade", nome: "Tempestade com Trovões", tipo: "loop", categoria: "ambiente", icone: "alerta", url: "/sons/amb-tempestade.ogg" },
  { id: "amb-vento", nome: "Vento Forte Uivando", tipo: "loop", categoria: "ambiente", icone: "ondas", url: "/sons/amb-vento-uivando.ogg" },
  { id: "amb-vento-frio", nome: "Vento Frio", tipo: "loop", categoria: "ambiente", icone: "ondas", url: "/sons/amb-vento-frio.ogg" },
  { id: "amb-vento-assombrado", nome: "Vento Assombrado", tipo: "loop", categoria: "ambiente", icone: "nevoa", url: "/sons/sfx-vento-assombrado.ogg" },
  { id: "amb-horror-fundo", nome: "Atmosfera de Horror", tipo: "loop", categoria: "ambiente", icone: "morte", url: "/sons/horror_ambience.ogg" },
  { id: "amb-zumbido", nome: "Zumbido Sinistro", tipo: "loop", categoria: "ambiente", icone: "morte", url: "/sons/sfx-zumbido-sinistro.ogg" },
  { id: "amb-fogueira", nome: "Fogueira / Lareira", tipo: "loop", categoria: "ambiente", icone: "descansoCurto", url: "/sons/amb-fogueira.ogg" },
  { id: "amb-taverna-multidao", nome: "Taverna Movimentada", tipo: "loop", categoria: "ambiente", icone: "grupo", url: "/sons/tavern_crowd.ogg" },
  { id: "amb-taverna-vozes", nome: "Burburinho de Vozes", tipo: "loop", categoria: "ambiente", icone: "grupo", url: "/sons/amb-taverna-vozes.ogg" },
  { id: "amb-rio", nome: "Rio / Riacho Correndo", tipo: "loop", categoria: "ambiente", icone: "ondas", url: "/sons/amb-rio-correnteza.ogg" },
  { id: "amb-ondas", nome: "Lago / Ondas na Pedra", tipo: "loop", categoria: "ambiente", icone: "ondas", url: "/sons/waves_rock.ogg" },
  { id: "amb-corvos", nome: "Bando de Corvos", tipo: "loop", categoria: "ambiente", icone: "amedrontado", url: "/sons/sfx-corvos-bando.ogg" },

  // ---- MELHORES EFEITOS ONE-SHOT (CURADORIA ENXUTA) ----
  // Vozes & Gritos (5)
  { id: "sfx-grito-morte", nome: "Grito Humano", tipo: "oneshot", categoria: "vozes", icone: "morte", url: "/sons/sfx-grito-morte.ogg" },
  { id: "sfx-grito-guerra", nome: "Grito de Guerra", tipo: "oneshot", categoria: "vozes", icone: "combate", url: "/sons/sfx-grito-guerra.ogg" },
  { id: "sfx-gemidos-agonia", nome: "Gemidos de Agonia", tipo: "oneshot", categoria: "vozes", icone: "inconsciente", url: "/sons/sfx-gemidos-agonia.ogg" },
  { id: "sfx-vozes-gemendo", nome: "Coro Gemendo", tipo: "oneshot", categoria: "vozes", icone: "amedrontado", url: "/sons/sfx-vozes-gemendo.ogg" },
  { id: "sfx-risada-sinistra", nome: "Risada Sinistra", tipo: "oneshot", categoria: "vozes", icone: "morte", url: "/sons/sfx-risada-sinistra.ogg" },

  // Combate & Impacto (5)
  { id: "sfx-espada-metal", nome: "Espada no Aço", tipo: "oneshot", categoria: "combate", icone: "combate", url: "/sons/sfx-espada-metal.ogg" },
  { id: "sfx-choque-aco", nome: "Choque de Armadura", tipo: "oneshot", categoria: "combate", icone: "ca", url: "/sons/sfx-choque-aco.ogg" },
  { id: "sfx-pancada-clava", nome: "Pancada Pesada", tipo: "oneshot", categoria: "combate", icone: "combate", url: "/sons/sfx-pancada-clava.ogg" },
  { id: "sfx-osso-quebrando", nome: "Osso Quebrando", tipo: "oneshot", categoria: "combate", icone: "morte", url: "/sons/sfx-osso-quebrando.ogg" },
  { id: "sfx-explosao-perto", nome: "Explosão", tipo: "oneshot", categoria: "combate", icone: "evocacao", url: "/sons/sfx-explosao-perto.ogg" },

  // Magia (3)
  { id: "sfx-magia-sombria", nome: "Magia Sombria", tipo: "oneshot", categoria: "magia", icone: "necromancia", url: "/sons/sfx-magia-sombria.ogg" },
  { id: "sfx-magia-vortice", nome: "Portal Mágico", tipo: "oneshot", categoria: "magia", icone: "magia", url: "/sons/sfx-magia-vortice.ogg" },
  { id: "sfx-magia-eletrica", nome: "Raio Arcano", tipo: "oneshot", categoria: "magia", icone: "evocacao", url: "/sons/sfx-magia-eletrica.ogg" },

  // Horror & Criaturas (7)
  { id: "sfx-tensao-subindo", nome: "Crescendo de Tensão", tipo: "oneshot", categoria: "horror", icone: "alerta", url: "/sons/sfx-tensao-subindo.ogg" },
  { id: "sfx-zumbi-rosnado", nome: "Zumbi / Morto-Vivo", tipo: "oneshot", categoria: "horror", icone: "morte", url: "/sons/sfx-zumbi-rosnado.ogg" },
  { id: "sfx-monstro-ataque", nome: "Criatura / Banshee", tipo: "oneshot", categoria: "horror", icone: "amedrontado", url: "/sons/sfx-monstro-ataque.ogg" },
  { id: "sfx-lobo-uivo", nome: "Uivo de Lobo", tipo: "oneshot", categoria: "horror", icone: "encontros", url: "/sons/sfx-lobo-uivo.ogg" },
  { id: "sfx-fera-rosnando", nome: "Fera Rosnando", tipo: "oneshot", categoria: "horror", icone: "encontros", url: "/sons/sfx-fera-rosnando.ogg" },
  { id: "sfx-corvo", nome: "Corvo", tipo: "oneshot", categoria: "horror", icone: "amedrontado", url: "/sons/sfx-corvo.ogg" },
  { id: "sfx-coruja", nome: "Coruja", tipo: "oneshot", categoria: "horror", icone: "descansoLongo", url: "/sons/sfx-coruja.ogg" },

  // Passos, Portas & Clima (9)
  { id: "sfx-passos-correndo", nome: "Pessoa Correndo", tipo: "oneshot", categoria: "foley", icone: "deslocamento", url: "/sons/sfx-passos-correndo.ogg" },
  { id: "sfx-passos-floresta", nome: "Passos em Folhas", tipo: "oneshot", categoria: "foley", icone: "deslocamento", url: "/sons/sfx-passos-floresta.ogg" },
  { id: "sfx-porta-rangendo", nome: "Porta Rangendo", tipo: "oneshot", categoria: "foley", icone: "trancado", url: "/sons/sfx-porta-rangendo.ogg" },
  { id: "sfx-portao-fechando", nome: "Portão Batendo", tipo: "oneshot", categoria: "foley", icone: "trancado", url: "/sons/sfx-portao-fechando.ogg" },
  { id: "sfx-batida-porta", nome: "Batidas na Porta", tipo: "oneshot", categoria: "foley", icone: "alerta", url: "/sons/sfx-batida-porta.ogg" },
  { id: "sfx-correntes", nome: "Correntes", tipo: "oneshot", categoria: "foley", icone: "trancado", url: "/sons/sfx-correntes.ogg" },
  { id: "sfx-vidro-quebrando", nome: "Vidro Quebrando", tipo: "oneshot", categoria: "foley", icone: "concentracao", url: "/sons/sfx-vidro-quebrando.ogg" },
  { id: "sfx-sino-igreja", nome: "Sino de Igreja", tipo: "oneshot", categoria: "clima", icone: "local", url: "/sons/sfx-sino-igreja.ogg" },
  { id: "sfx-trovao", nome: "Trovão", tipo: "oneshot", categoria: "clima", icone: "iniciativa", url: "/sons/sfx-trovao.ogg" },
];

const CENAS_BASE = [
  { id: "batalha-epica", nome: "Batalha Épica", camadas: [{ faixaId: "mus-batalha-epica", volume: 0.85 }] },
  { id: "combate-orquestral", nome: "Combate Orquestral", camadas: [{ faixaId: "mus-batalha-orquestral", volume: 0.85 }] },
  { id: "batalha-chefe", nome: "Batalha de Chefe", camadas: [{ faixaId: "mus-chefe-cruzada", volume: 0.85 }, { faixaId: "amb-tempestade", volume: 0.45 }] },
  { id: "catedral-orgao", nome: "Catedral / Órgão", camadas: [{ faixaId: "mus-orgao-gotico", volume: 0.82 }, { faixaId: "amb-vento-assombrado", volume: 0.35 }] },
  { id: "danca-macabra", nome: "Dança Macabra", camadas: [{ faixaId: "mus-danca-macabra", volume: 0.82 }] },
  { id: "taverna-animada", nome: "Taverna Medieval", camadas: [{ faixaId: "mus-taverna-medieval", volume: 0.72 }, { faixaId: "amb-taverna-multidao", volume: 0.5 }, { faixaId: "amb-fogueira", volume: 0.45 }] },
  { id: "descanso-alaude", nome: "Descanso / Alaúde", camadas: [{ faixaId: "mus-alaude-calmo", volume: 0.78 }, { faixaId: "amb-fogueira", volume: 0.5 }, { faixaId: "amb-chuva-telhado", volume: 0.35 }] },
  { id: "vila-nevoa", nome: "Vila na Névoa", camadas: [{ faixaId: "mus-conto-meia-noite", volume: 0.72 }, { faixaId: "amb-vento-frio", volume: 0.4 }] },
  { id: "castelo-nobre", nome: "Corte / Fortaleza", camadas: [{ faixaId: "mus-senhor-terras", volume: 0.78 }, { faixaId: "amb-fogueira", volume: 0.35 }] },
  { id: "exploracao-nevoa", nome: "Exploração Sombria", camadas: [{ faixaId: "mus-corredor-escuro", volume: 0.76 }, { faixaId: "amb-vento-assombrado", volume: 0.45 }] },
  { id: "cripta-masmorra", nome: "Cripta / Masmorra", camadas: [{ faixaId: "mus-masmorra-sombria", volume: 0.78 }, { faixaId: "amb-horror-fundo", volume: 0.45 }, { faixaId: "amb-zumbido", volume: 0.32 }] },
  { id: "horror-pavor", nome: "Pavor & Emboscada", camadas: [{ faixaId: "mus-horror-pavor", volume: 0.82 }, { faixaId: "amb-vento", volume: 0.4 }] },
  { id: "ritual-sombras", nome: "Ritual das Sombras", camadas: [{ faixaId: "mus-ritual-sombras", volume: 0.78 }, { faixaId: "amb-fogueira", volume: 0.5 }] },
  { id: "estrada-chuva", nome: "Estrada sob Chuva", camadas: [{ faixaId: "amb-chuva", volume: 0.8 }, { faixaId: "amb-vento", volume: 0.42 }] },
  { id: "tempestade-noite", nome: "Tempestade Sombria", camadas: [{ faixaId: "amb-tempestade", volume: 0.85 }, { faixaId: "amb-vento", volume: 0.45 }] },
  { id: "margem-rio", nome: "Margem do Rio", camadas: [{ faixaId: "amb-rio", volume: 0.75 }, { faixaId: "amb-vento-frio", volume: 0.35 }] },
  { id: "cemiterio", nome: "Cemitério / Corvos", camadas: [{ faixaId: "amb-vento-assombrado", volume: 0.7 }, { faixaId: "amb-corvos", volume: 0.55 }, { faixaId: "mus-horror-crianca", volume: 0.45 }] },
];

const PADRAO = {
  versao: 5,
  cenaAtivaId: null,
  silenciado: false,
  corteSeco: false,
  modoCaixaSom: true,
  playlistUrl: "",
  faixas: FAIXAS_BASE,
  camadasAtivas: [],
  cenas: CENAS_BASE,
  faixasOcultas: [],
  cenasOcultas: [],
  faixasEditadas: {}, // id -> { nome?, icone?, cor?, categoria?, tipo? }
  cenasEditadas: {}, // id -> { nome?, icone?, cor?, camadas? }
  favoritos: ["sfx-espada-metal", "sfx-choque-aco", "sfx-pancada-clava", "sfx-magia-sombria", "sfx-monstro-ataque", "sfx-corvo", "sfx-porta-rangendo", "sfx-trovao"],
  ordemFaixas: [], // ids na ordem preferida
  ordemCenas: [], // ids na ordem preferida
};

function aplicarOrdem(lista, ordem) {
  if (!Array.isArray(ordem) || ordem.length === 0) return lista;
  const pos = new Map(ordem.map((id, i) => [id, i]));
  return [...lista].sort((a, b) => {
    const ia = pos.has(a.id) ? pos.get(a.id) : 99999;
    const ib = pos.has(b.id) ? pos.get(b.id) : 99999;
    return ia - ib;
  });
}

function ler() {
  const salvo = lerDados("som", null);
  if (!salvo) return { ...PADRAO, faixas: [...FAIXAS_BASE], cenas: [...CENAS_BASE] };

  const idsBase = new Set(FAIXAS_BASE.map((b) => b.id));
  const idsCenasBase = new Set(CENAS_BASE.map((b) => b.id));
  const faixasOcultas = new Set(Array.isArray(salvo.faixasOcultas) ? salvo.faixasOcultas : []);
  const cenasOcultas = new Set(Array.isArray(salvo.cenasOcultas) ? salvo.cenasOcultas : []);
  const faixasEditadas = salvo.faixasEditadas && typeof salvo.faixasEditadas === "object" ? salvo.faixasEditadas : {};
  const cenasEditadas = salvo.cenasEditadas && typeof salvo.cenasEditadas === "object" ? salvo.cenasEditadas : {};

  // Preserva uploads locais / downloads do YouTube (/api/audio/...) e URLs externas válidas
  const customFaixas = (salvo.faixas || []).filter(
    (f) =>
      f &&
      f.url &&
      !String(f.url).startsWith("synth:") &&
      !String(f.url).includes("actions.google.com") &&
      !String(f.url).startsWith("/sons/") &&
      !idsBase.has(f.id)
  );

  const todasFaixas = [...FAIXAS_BASE, ...customFaixas]
    .filter((f) => !faixasOcultas.has(f.id))
    .map((f) => {
      const ed = faixasEditadas[f.id];
      if (!ed) return f;
      return {
        ...f,
        ...(ed.nome ? { nome: ed.nome } : {}),
        ...(ed.icone ? { icone: ed.icone } : {}),
        ...(ed.cor !== undefined ? { cor: ed.cor } : {}),
        ...(ed.categoria ? { categoria: ed.categoria } : {}),
        ...(ed.tipo === "loop" || ed.tipo === "oneshot" ? { tipo: ed.tipo } : {}),
      };
    });
  const faixasOrdenadas = aplicarOrdem(todasFaixas, salvo.ordemFaixas);
  const idsDisponiveis = new Set(faixasOrdenadas.map((f) => f.id));

  const customCenas = (salvo.cenas || []).filter(
    (c) => c && !idsCenasBase.has(c.id) && Array.isArray(c.camadas) && c.camadas.length > 0
  );
  const todasCenas = [...CENAS_BASE, ...customCenas]
    .filter((c) => !cenasOcultas.has(c.id))
    .map((c) => {
      const ed = cenasEditadas[c.id];
      const base = ed
        ? {
            ...c,
            ...(ed.nome ? { nome: ed.nome } : {}),
            ...(ed.icone ? { icone: ed.icone } : {}),
            ...(ed.cor !== undefined ? { cor: ed.cor } : {}),
            ...(Array.isArray(ed.camadas) ? { camadas: ed.camadas } : {}),
          }
        : c;
      return { ...base, camadas: (base.camadas || []).filter((k) => idsDisponiveis.has(k.faixaId)) };
    })
    .filter((c) => c.camadas.length > 0);
  const cenasOrdenadas = aplicarOrdem(todasCenas, salvo.ordemCenas);

  return {
    ...PADRAO,
    ...salvo,
    faixas: faixasOrdenadas,
    cenas: cenasOrdenadas,
    faixasOcultas: [...faixasOcultas],
    cenasOcultas: [...cenasOcultas],
    faixasEditadas,
    cenasEditadas,
    camadasAtivas: (salvo.camadasAtivas || []).filter((k) => idsDisponiveis.has(k.faixaId)),
  };
}

function paraJogadores(estado) {
  if (estado.silenciado || estado.modoCaixaSom) {
    return { versao: estado.versao, silenciado: true, corteSeco: !!estado.corteSeco, camadas: [] };
  }
  const porId = new Map((estado.faixas || []).map((f) => [f.id, f]));
  const camadas = (estado.camadasAtivas || [])
    .map((c) => {
      const f = porId.get(c.faixaId);
      if (!f || String(f.url).startsWith("synth:")) return null;
      return { id: f.id, url: f.url, volume: Math.max(0, Math.min(1.2, Number(c.volume) || 0)) };
    })
    .filter(Boolean);
  return { versao: estado.versao, silenciado: false, corteSeco: false, camadas };
}

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = ler();
  return Response.json(s.mestre ? estado : paraJogadores(estado));
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre controla o som", 403);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  return comFila("som", () => {
    const atual = ler();

    if (corpo.restaurarPadroes) {
      const restaurado = {
        ...atual,
        versao: (Number(atual.versao) || 0) + 1,
        faixasOcultas: [],
        cenasOcultas: [],
        faixasEditadas: {},
        cenasEditadas: {},
        favoritos: [...PADRAO.favoritos],
        ordemFaixas: [],
        ordemCenas: [],
      };
      salvarDados("som", restaurado, { emitirEvento: false });
      const finalEstado = ler();
      emitir({ tipo: "som_mudou", versao: finalEstado.versao });
      return Response.json(finalEstado);
    }

    const bruto = {
      versao: (Number(atual.versao) || 0) + 1,
      cenaAtivaId: corpo.cenaAtivaId !== undefined ? corpo.cenaAtivaId : atual.cenaAtivaId,
      silenciado: corpo.silenciado !== undefined ? !!corpo.silenciado : atual.silenciado,
      corteSeco: !!corpo.corteSeco,
      modoCaixaSom: corpo.modoCaixaSom !== undefined ? !!corpo.modoCaixaSom : !!atual.modoCaixaSom,
      playlistUrl: corpo.playlistUrl !== undefined ? String(corpo.playlistUrl).slice(0, 400) : (atual.playlistUrl || ""),
      faixas: Array.isArray(corpo.faixas) ? corpo.faixas.filter((f) => f && !String(f.url || "").startsWith("synth:")) : atual.faixas,
      camadasAtivas: Array.isArray(corpo.camadasAtivas) ? corpo.camadasAtivas : atual.camadasAtivas,
      cenas: Array.isArray(corpo.cenas) ? corpo.cenas : atual.cenas,
      faixasOcultas: Array.isArray(corpo.faixasOcultas) ? corpo.faixasOcultas : atual.faixasOcultas,
      cenasOcultas: Array.isArray(corpo.cenasOcultas) ? corpo.cenasOcultas : atual.cenasOcultas,
      faixasEditadas: corpo.faixasEditadas && typeof corpo.faixasEditadas === "object" ? corpo.faixasEditadas : atual.faixasEditadas,
      cenasEditadas: corpo.cenasEditadas && typeof corpo.cenasEditadas === "object" ? corpo.cenasEditadas : atual.cenasEditadas,
      favoritos: Array.isArray(corpo.favoritos) ? corpo.favoritos.filter((id) => typeof id === "string").slice(0, 20) : (atual.favoritos || PADRAO.favoritos),
      ordemFaixas: Array.isArray(corpo.ordemFaixas) ? corpo.ordemFaixas : atual.ordemFaixas,
      ordemCenas: Array.isArray(corpo.ordemCenas) ? corpo.ordemCenas : atual.ordemCenas,
    };

    salvarDados("som", bruto, { emitirEvento: false });
    const finalEstado = ler();
    emitir({ tipo: "som_mudou", versao: finalEstado.versao });
    return Response.json(finalEstado);
  });
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre dispara efeitos", 403);
  const corpo = await lerJson(req);
  if (!corpo || !corpo.url || String(corpo.url).startsWith("synth:")) {
    return erro("Informe a URL de um efeito válido", 400);
  }

  const ts = Number(corpo.ts) || Date.now();
  emitir({
    tipo: "som_efeito",
    id: corpo.id ? String(corpo.id) : undefined,
    url: String(corpo.url),
    volume: Math.max(0, Math.min(1.5, Number(corpo.volume ?? 1.0))),
    ts,
  });
  return Response.json({ ok: true, ts });
}
