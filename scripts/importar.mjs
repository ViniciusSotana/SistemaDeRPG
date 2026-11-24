// Importa um pacote de dados (NPCs, itens, locais…) para a pasta data/.
// Uso:  npm run importar            (usa dados-iniciais/maldicao-de-strahd.json)
//       node scripts/importar.mjs caminho/do/arquivo.json
// O que já existe é pulado (procura pela referência "ref" do pacote e, se não achar, pelo nome),
// então pode rodar de novo sem duplicar — e sem apagar o que você editou no app.
import fs from "fs";
import path from "path";
import crypto from "crypto";

const arquivo = process.argv[2] || "dados-iniciais/maldicao-de-strahd.json";
const pacote = JSON.parse(fs.readFileSync(arquivo, "utf8"));
const pastaDados = path.join(process.cwd(), "data");
fs.mkdirSync(pastaDados, { recursive: true });

// ---------- Migrações de versões antigas do app ----------
// Elas só reorganizam o que já existe; nunca apagam nem sobrescrevem o que você editou.
const ler = (nome) => {
  const f = path.join(pastaDados, `${nome}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
};
const gravar = (nome, dados) => {
  const f = path.join(pastaDados, `${nome}.json`);
  fs.writeFileSync(f + ".tmp", JSON.stringify(dados, null, 2), "utf8");
  fs.renameSync(f + ".tmp", f);
};
let itensAtuais = ler("itens");
if (itensAtuais) {
  // 1) Armas que estavam no módulo separado "Armas" voltam para Itens, na categoria "Arma".
  const armasAntigas = ler("armas");
  if (armasAntigas) {
    const refs = new Set(itensAtuais.map((i) => i.ref).filter(Boolean));
    const nomes = new Set(itensAtuais.map((i) => String(i.nome).toLowerCase()));
    let movidas = 0;
    for (const a of armasAntigas) {
      if ((a.ref && refs.has(a.ref)) || nomes.has(String(a.nome).toLowerCase())) continue;
      itensAtuais.push({ ...a, categoria: "Arma" });
      movidas++;
    }
    fs.renameSync(path.join(pastaDados, "armas.json"), path.join(pastaDados, "armas.migrado.json"));
    console.log(`itens: ${movidas} armas trazidas do antigo módulo Armas (armas.json virou armas.migrado.json)`);
  }
  // 2) Itens sem categoria ganham uma, a partir do tipo antigo.
  const doPacote = new Map();
  for (const i of pacote.itens || []) { if (i.ref) doPacote.set(i.ref, i); doPacote.set(String(i.nome).toLowerCase(), i); }
  let categorizados = 0;
  for (const i of itensAtuais) {
    if (!i.categoria) {
      i.categoria = i.tipo === "Arma" ? "Arma" : i.tipo === "Armadura/Escudo" ? "Armadura" : "Itens Gerais";
      if (i.categoria !== "Itens Gerais") delete i.tipo;
      categorizados++;
    }
    // Campos novos vindos do pacote (ex.: CA da armadura) entram só se ainda não existirem.
    const base = doPacote.get(i.ref) || doPacote.get(String(i.nome).toLowerCase());
    if (base) for (const [k, v] of Object.entries(base)) if (!(k in i) && k !== "tipo") i[k] = v;
  }
  if (armasAntigas || categorizados) console.log(`itens: ${categorizados} itens receberam categoria`);
  gravar("itens", itensAtuais);
}

for (const [colecao, novos] of Object.entries(pacote)) {
  const destino = path.join(pastaDados, `${colecao}.json`);
  const atuais = fs.existsSync(destino) ? JSON.parse(fs.readFileSync(destino, "utf8")) : [];
  const refs = new Set(atuais.map((i) => i.ref).filter(Boolean));
  const nomes = new Set(atuais.map((i) => String(i.nome || i.titulo).toLowerCase()));
  let adicionados = 0;
  for (const item of novos) {
    if ((item.ref && refs.has(item.ref)) || nomes.has(String(item.nome).toLowerCase())) continue;
    const agora = new Date().toISOString();
    atuais.push({ ...item, id: crypto.randomBytes(6).toString("hex"), criadoEm: agora, atualizadoEm: agora });
    adicionados++;
  }
  fs.writeFileSync(destino + ".tmp", JSON.stringify(atuais, null, 2), "utf8");
  fs.renameSync(destino + ".tmp", destino);
  console.log(`${colecao}: ${adicionados} adicionados, ${novos.length - adicionados} já existiam`);
}
