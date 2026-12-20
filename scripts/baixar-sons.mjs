// Baixa 15 músicas reais MP3 (Incompetech CC-BY 4.0) + 56 ambientes e SFX reais OGG
// (Google Actions Sound Library, Wikimedia Commons DP/CC0/CC-BY-SA, Kenney CC0) para public/sons/.
import fs from "fs";
import path from "path";

const DESTINO = path.join(process.cwd(), "public", "sons");
fs.mkdirSync(DESTINO, { recursive: true });

const AUDIOS = [
  // ---- 15 MÚSICAS REAIS (Kevin MacLeod / Incompetech — CC-BY 4.0) ----
  ["musica-batalha-epica.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Volatile%20Reaction.mp3"],
  ["musica-batalha-orquestral.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Clash%20Defiant.mp3"],
  ["musica-chefe-cruzada.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Crusade.mp3"],
  ["musica-orgao-gotico.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Toccata%20and%20Fugue%20in%20D%20Minor.mp3"],
  ["musica-danca-macabra.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Danse%20Macabre.mp3"],
  ["musica-horror-crianca.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Darkest%20Child.mp3"],
  ["musica-horror-pavor.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Dread.mp3"],
  ["musica-masmorra-sombria.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Oppressive%20Gloom.mp3"],
  ["musica-corredor-escuro.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Dark%20Hallway.mp3"],
  ["musica-horror-classico.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Classic%20Horror%201.mp3"],
  ["musica-ritual-sombras.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Shadowlands%203%20-%20Machine.mp3"],
  ["musica-taverna-medieval.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Minstrel%20Guild.mp3"],
  ["musica-alaude-calmo.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Suonatore%20di%20Liuto.mp3"],
  ["musica-conto-meia-noite.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Midnight%20Tale.mp3"],
  ["musica-senhor-das-terras.mp3", "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Lord%20of%20the%20Land.mp3"],

  // ---- GOOGLE ACTIONS: VOZES, GRITOS, GEMIDOS & MULTIDÃO ----
  ["sfx-grito-morte.ogg", "https://actions.google.com/sounds/v1/human_voices/death_impact_yell_single.ogg"],
  ["sfx-gritos-multiplos.ogg", "https://actions.google.com/sounds/v1/human_voices/death_impact_yell_multiple.ogg"],
  ["sfx-grito-guerra.ogg", "https://actions.google.com/sounds/v1/crowds/battle_cry_high_pitch.ogg"],
  ["sfx-gemidos-agonia.ogg", "https://actions.google.com/sounds/v1/crowds/battle_agony_moans.ogg"],
  ["sfx-vozes-gemendo.ogg", "https://actions.google.com/sounds/v1/crowds/voices_moaning.ogg"],
  ["sfx-choro-desespero.ogg", "https://actions.google.com/sounds/v1/human_voices/male_dramatic_crying.ogg"],
  ["sfx-respiracao-correndo.ogg", "https://actions.google.com/sounds/v1/human_voices/breathing_running.ogg"],
  ["sfx-horda-aproximando.ogg", "https://actions.google.com/sounds/v1/crowds/wild_battle_crowd_approach.ogg"],
  ["amb-taverna-vozes.ogg", "https://actions.google.com/sounds/v1/crowds/murmuring_and_talking_men.ogg"],

  // ---- GOOGLE ACTIONS: MONSTROS, HORROR & MAGIA ----
  ["sfx-zumbi-rosnado.ogg", "https://actions.google.com/sounds/v1/horror/aggressive_zombie_snarls.ogg"],
  ["sfx-monstro-ataque.ogg", "https://actions.google.com/sounds/v1/horror/female_monster_attacking.ogg"],
  ["sfx-osso-quebrando.ogg", "https://actions.google.com/sounds/v1/horror/leg_bone_break.ogg"],
  ["sfx-golpe-carne.ogg", "https://actions.google.com/sounds/v1/horror/meat_punch.ogg"],
  ["sfx-corte-carne.ogg", "https://actions.google.com/sounds/v1/horror/cutting_flesh.ogg"],
  ["sfx-esqueleto-ossos.ogg", "https://actions.google.com/sounds/v1/horror/carcass_shake_rib_cage.ogg"],
  ["sfx-vento-assombrado.ogg", "https://actions.google.com/sounds/v1/horror/hallow_wind.ogg"],
  ["sfx-zumbido-sinistro.ogg", "https://actions.google.com/sounds/v1/horror/ambient_hum_pitched.ogg"],
  ["sfx-vulto-swoosh.ogg", "https://actions.google.com/sounds/v1/horror/swoosh.ogg"],
  ["sfx-magia-sombria.ogg", "https://actions.google.com/sounds/v1/science_fiction/forboding_resonance.ogg"],
  ["sfx-magia-vortice.ogg", "https://actions.google.com/sounds/v1/science_fiction/sci_fi_vortex.ogg"],
  ["sfx-magia-eletrica.ogg", "https://actions.google.com/sounds/v1/science_fiction/electric_ring_long.ogg"],
  ["sfx-tensao-subindo.ogg", "https://actions.google.com/sounds/v1/science_fiction/suspense_builder.ogg"],

  // ---- GOOGLE ACTIONS: ESPADAS, PANCADAS, EXPLOSÕES, PASSOS & PORTAS ----
  ["sfx-espada-metal.ogg", "https://actions.google.com/sounds/v1/impacts/crash_metal_sliding_on_metal.ogg"],
  ["sfx-choque-aco.ogg", "https://actions.google.com/sounds/v1/impacts/crash_ribbon_steel_big_crash.ogg"],
  ["sfx-socos-serie.ogg", "https://actions.google.com/sounds/v1/impacts/body_punch_series.ogg"],
  ["sfx-pancada-clava.ogg", "https://actions.google.com/sounds/v1/impacts/hit_with_club.ogg"],
  ["sfx-correntes.ogg", "https://actions.google.com/sounds/v1/impacts/chain_jingle.ogg"],
  ["sfx-vidro-quebrando.ogg", "https://actions.google.com/sounds/v1/impacts/glass_windows_breaking.ogg"],
  ["sfx-explosao-perto.ogg", "https://actions.google.com/sounds/v1/weapons/big_explosion_cut_off.ogg"],
  ["sfx-explosao-distante.ogg", "https://actions.google.com/sounds/v1/weapons/big_explosion_distant.ogg"],
  ["sfx-passos-correndo.ogg", "https://actions.google.com/sounds/v1/foley/dress_shoe_jog_on_wood.ogg"],
  ["sfx-passos-floresta.ogg", "https://actions.google.com/sounds/v1/foley/footsteps_on_fallen_leaves.ogg"],
  ["sfx-passos-caminhando.ogg", "https://actions.google.com/sounds/v1/foley/walk.ogg"],
  ["sfx-porta-rangendo.ogg", "https://actions.google.com/sounds/v1/doors/creaking_wooden_door.ogg"],
  ["sfx-portao-fechando.ogg", "https://actions.google.com/sounds/v1/doors/heavy_door_close.ogg"],
  ["sfx-batida-porta.ogg", "https://actions.google.com/sounds/v1/doors/knock_on_wooden_door.ogg"],
  ["sfx-sino-proximo.ogg", "https://actions.google.com/sounds/v1/alarms/medium_bell_ringing_near.ogg"],

  // ---- GOOGLE ACTIONS: ANIMAIS, CLIMA & FOGUEIRA ----
  ["sfx-corvo.ogg", "https://actions.google.com/sounds/v1/animals/crow_call.ogg"],
  ["sfx-corvos-bando.ogg", "https://actions.google.com/sounds/v1/animals/crows_caw_in_field.ogg"],
  ["sfx-coruja.ogg", "https://actions.google.com/sounds/v1/animals/owl_hooting.ogg"],
  ["sfx-fera-rosnando.ogg", "https://actions.google.com/sounds/v1/animals/dog_growling.ogg"],
  ["amb-tempestade.ogg", "https://actions.google.com/sounds/v1/weather/afternoon_storm_long.ogg"],
  ["sfx-trovao.ogg", "https://actions.google.com/sounds/v1/weather/distant_thunder.ogg"],
  ["amb-chuva-forte.ogg", "https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg"],
  ["amb-chuva-telhado.ogg", "https://actions.google.com/sounds/v1/weather/rain_on_rooftop.ogg"],
  ["amb-chuva-leve.ogg", "https://actions.google.com/sounds/v1/weather/light_rain.ogg"],
  ["amb-rio-correnteza.ogg", "https://actions.google.com/sounds/v1/water/small_stream_flowing.ogg"],
  ["amb-vento-frio.ogg", "https://actions.google.com/sounds/v1/weather/strong_wind.ogg"],
  ["amb-vento-uivando.ogg", "https://actions.google.com/sounds/v1/weather/desert_howling_wind.ogg"],
  ["amb-fogueira.ogg", "https://actions.google.com/sounds/v1/ambiences/fire.ogg"],

  // ---- WIKIMEDIA COMMONS (DP / CC0 / CC-BY-SA) ----
  ["sfx-lobo-uivo.ogg", "https://upload.wikimedia.org/wikipedia/commons/8/87/Wolf_howls.ogg"],
  ["sfx-risada-sinistra.ogg", "https://upload.wikimedia.org/wikipedia/commons/4/48/Evil_laugh.ogg"],
  ["sfx-risada-maligna.ogg", "https://upload.wikimedia.org/wikipedia/commons/f/fb/Evil_laughter.ogg"],
  ["sfx-sino-igreja.ogg", "https://upload.wikimedia.org/wikipedia/commons/5/5a/Samariter_Church_Bell_I_%28Es%29.ogg"],

  // ---- KENNEY RPG & IMPACT SOUNDS (CC0-1.0) ----
  ["sfx-sacar-espada.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/draw_knife_1.ogg"],
  ["sfx-corte-lamina.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/knife_slice.ogg"],
  ["sfx-golpe-machado.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/chop.ogg"],
  ["sfx-impacto-metal.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/main/addons/kenney%20impact%20sounds/impact_metal_heavy_000.ogg"],
  ["sfx-impacto-soco.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/main/addons/kenney%20impact%20sounds/impact_punch_heavy_000.ogg"],
  ["sfx-sino-pesado.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-impact-sounds-for-godot/main/addons/kenney%20impact%20sounds/impact_bell_heavy_000.ogg"],
  ["sfx-moedas.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/handle_coins.ogg"],
  ["sfx-grimorio-pagina.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/book_flip_1.ogg"],
  ["sfx-porta-abrindo.ogg", "https://raw.githubusercontent.com/Boyquotes/kenney-rpg-audio-for-godot/main/addons/kenney%20rpg%20audio/door_open_1.ogg"],
];

async function baixarUm(arquivo, url) {
  const dest = path.join(DESTINO, arquivo);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 4000) {
    return { status: "skip", arquivo, bytes: fs.statSync(dest).size };
  }
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "RPG-Audio-Downloader/1.0 (tabletop companion)" },
        redirect: "follow",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1500) throw new Error(`Muito pequeno (${buf.length} bytes)`);
      fs.writeFileSync(dest, buf);
      return { status: "ok", arquivo, bytes: buf.length };
    } catch (e) {
      if (tentativa === 2) return { status: "fail", arquivo, erro: e.message };
      await new Promise((r) => setTimeout(r, 600));
    }
  }
}

async function main() {
  const CONC = 6;
  let idx = 0;
  let ok = 0;
  let skip = 0;
  let fail = 0;
  const falhas = [];

  async function worker() {
    while (idx < AUDIOS.length) {
      const my = idx++;
      const [arquivo, url] = AUDIOS[my];
      const r = await baixarUm(arquivo, url);
      if (r.status === "ok") {
        ok++;
        console.log(`[OK] ${arquivo} (${Math.round(r.bytes / 1024)} KB)`);
      } else if (r.status === "skip") {
        skip++;
      } else {
        fail++;
        falhas.push(`${arquivo}: ${r.erro}`);
        console.warn(`[FALHA] ${arquivo}: ${r.erro}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONC }, () => worker()));
  console.log(`\nResumo áudios: ${ok} novos, ${skip} já existiam, ${fail} falha(s) de ${AUDIOS.length}.`);
  if (falhas.length) {
    console.log("Falhas:", falhas.join("\n"));
  }
}

main();
