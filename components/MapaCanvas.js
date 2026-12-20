"use client";
// Canvas VTT Profissional do Atlas de Baróvia:
// - Névoa com NUVENS GÓTICAS contínuas (ZERO argolas concêntricas!).
// - Para o Mestre: nuvens em ~52% de transparência no canvas local para apagar/pintar com fluidez 60 FPS.
// - Para o Jogador: imagem já achatada pelo servidor (sharp) com nuvens 100% opacas e bordas macias.
// - Alfinetes colaborativos clicáveis (com ícone, cor, rótulo e anotação!).
// - Tokens arrastáveis, Retângulo de Sala, Régua opcional, Zoom focal (wheel + pinch) e Ping pulsante.
import { useCallback, useEffect, useRef, useState } from "react";
import Icone from "./Icone";

// Gera uma textura de nuvens góticas em canvas offscreen para o preview semitransparente do Mestre
function criarTexturaNuvensCanvas(w, h) {
  const off = document.createElement("canvas");
  off.width = Math.max(64, Math.min(1200, w));
  off.height = Math.max(64, Math.min(1200, h));
  const ctx = off.getContext("2d");
  const ow = off.width;
  const oh = off.height;

  const gradBg = ctx.createRadialGradient(ow * 0.5, oh * 0.5, 0, ow * 0.5, oh * 0.5, Math.max(ow, oh) * 0.7);
  gradBg.addColorStop(0, "#1c1828");
  gradBg.addColorStop(1, "#0b0812");
  ctx.fillStyle = gradBg;
  ctx.fillRect(0, 0, ow, oh);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 70; i++) {
    const cx = rand() * ow;
    const cy = rand() * oh;
    const r = (0.07 + rand() * 0.16) * Math.max(ow, oh);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const cor = i % 3 === 0 ? "58, 52, 78" : i % 3 === 1 ? "38, 34, 54" : "76, 70, 99";
    g.addColorStop(0, `rgba(${cor}, 0.52)`);
    g.addColorStop(1, `rgba(${cor}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return off;
}

export default function MapaCanvas({
  mapa,
  ehMestre,
  verComoJogador,
  ferramenta = "mover", // mover | revelar | cobrir | rect-revelar | rect-cobrir | regua | ping | grupo | pin
  raio = 0.055,
  mostrarGrade = false,
  ping,
  aoFinalizarTraco,
  aoPing,
  aoMoverGrupo,
  aoAdicionarPin,
  aoClicarPin,
  aoMoverToken,
}) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const cloudTexRef = useRef(null);

  const [dim, setDim] = useState({ w: 0, h: 0 });
  const [tx, setTx] = useState({ x: 0, y: 0, s: 1 });
  const [retanguloPreview, setRetanguloPreview] = useState(null);
  const [reguaPreview, setReguaPreview] = useState(null);
  const [arrastandoToken, setArrastandoToken] = useState(null);

  const escalaMinRef = useRef(0.15);
  const escalaMaxRef = useRef(4.5);
  const natDimRef = useRef({ w: 0, h: 0 });

  const tracoAtualRef = useRef([]);
  const pintandoRef = useRef(false);
  const gestosRef = useRef(new Map());
  const pinchRef = useRef(null);
  const rectInicioRef = useRef(null);
  const reguaInicioRef = useRef(null);
  const tokenDragRef = useRef(null);

  const podeEditarNevoa = ehMestre && !verComoJogador;
  const podeColocarPin = ehMestre ? !verComoJogador : true;

  const centralizar = useCallback((nw = natDimRef.current.w, nh = natDimRef.current.h) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box || !nw || !nh) return setTx({ x: 0, y: 0, s: 1 });
    const s = Math.min(box.width / nw, box.height / nh, 1);
    const seguroS = Math.max(0.08, s);
    escalaMinRef.current = Math.min(0.12, seguroS * 0.55);
    escalaMaxRef.current = Math.max(4, seguroS * 8);
    setTx({
      x: (box.width - nw * seguroS) / 2,
      y: (box.height - nh * seguroS) / 2,
      s: seguroS,
    });
  }, []);

  const aplicarDimensoes = useCallback((img) => {
    if (!img) return;
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return;
    if (natDimRef.current.w === naturalWidth && natDimRef.current.h === naturalHeight) return;
    natDimRef.current = { w: naturalWidth, h: naturalHeight };
    const escala = Math.min(1, 1400 / Math.max(naturalWidth, naturalHeight));
    const w = Math.round(naturalWidth * escala);
    const h = Math.round(naturalHeight * escala);
    setDim({ w, h });
    centralizar(naturalWidth, naturalHeight);
  }, [centralizar]);

  useEffect(() => {
    natDimRef.current = { w: 0, h: 0 };
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      aplicarDimensoes(img);
    }
  }, [mapa?.id, mapa?.imagemUrl, aplicarDimensoes]);

  // Compõe nuvens usando máscara sólida contínua (zero argolas!)
  const comporNuvens = useCallback(() => {
    if (!ehMestre) return; // Jogador já recebe nuvens prontas do servidor!
    const canvas = canvasRef.current;
    const mask = maskCanvasRef.current;
    const tex = cloudTexRef.current;
    if (!canvas || !mask || !tex || !dim.w || !dim.h) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(tex, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }, [ehMestre, dim.w, dim.h]);

  const desenharTracoNaMascara = useCallback((mCtx, cw, ch, modo, raioNorm, pontos) => {
    if (!pontos?.length) return;
    const base = Math.max(cw, ch);
    const r = Math.max(6, (Number(raioNorm) || 0.055) * base);
    mCtx.globalCompositeOperation = modo === "cobrir" ? "source-over" : "destination-out";
    mCtx.fillStyle = "#fff";
    mCtx.strokeStyle = "#fff";
    mCtx.lineCap = "round";
    mCtx.lineJoin = "round";
    mCtx.lineWidth = r * 2;
    if (pontos.length === 1) {
      mCtx.beginPath();
      mCtx.arc(pontos[0][0] * cw, pontos[0][1] * ch, r, 0, Math.PI * 2);
      mCtx.fill();
    } else {
      mCtx.beginPath();
      mCtx.moveTo(pontos[0][0] * cw, pontos[0][1] * ch);
      for (let i = 1; i < pontos.length; i++) {
        mCtx.lineTo(pontos[i][0] * cw, pontos[i][1] * ch);
      }
      mCtx.stroke();
    }
    mCtx.globalCompositeOperation = "source-over";
  }, []);

  const redesenhar = useCallback(() => {
    if (!ehMestre || !dim.w || !dim.h || !mapa) return;
    if (!maskCanvasRef.current) maskCanvasRef.current = document.createElement("canvas");
    const mask = maskCanvasRef.current;
    mask.width = dim.w;
    mask.height = dim.h;
    if (!cloudTexRef.current || Math.abs(cloudTexRef.current.width - Math.min(1200, dim.w)) > 80) {
      cloudTexRef.current = criarTexturaNuvensCanvas(dim.w, dim.h);
    }

    const mCtx = mask.getContext("2d");
    mCtx.clearRect(0, 0, dim.w, dim.h);
    if (mapa.cobertoInicial !== false) {
      mCtx.fillStyle = "#fff";
      mCtx.fillRect(0, 0, dim.w, dim.h);
    }

    for (const t of mapa.tracos || []) {
      if (t.tipo === "retangulo") {
        const rx = Math.min(t.x1, t.x2) * dim.w;
        const ry = Math.min(t.y1, t.y2) * dim.h;
        const rw = Math.abs(t.x2 - t.x1) * dim.w;
        const rh = Math.abs(t.y2 - t.y1) * dim.h;
        mCtx.globalCompositeOperation = t.modo === "cobrir" ? "source-over" : "destination-out";
        mCtx.fillStyle = "#fff";
        mCtx.fillRect(rx, ry, rw, rh);
        mCtx.globalCompositeOperation = "source-over";
      } else {
        desenharTracoNaMascara(mCtx, dim.w, dim.h, t.modo, t.raio, t.pontos || []);
      }
    }
    comporNuvens();
  }, [ehMestre, dim.w, dim.h, mapa, desenharTracoNaMascara, comporNuvens]);

  useEffect(() => { redesenhar(); }, [redesenhar]);

  const aplicarZoom = useCallback((novoS, focoX, focoY) => {
    setTx((prev) => {
      const s = Math.max(escalaMinRef.current, Math.min(escalaMaxRef.current, novoS));
      if (Math.abs(s - prev.s) < 0.0001) return prev;
      const fx = focoX ?? (containerRef.current?.clientWidth || 0) / 2;
      const fy = focoY ?? (containerRef.current?.clientHeight || 0) / 2;
      const ratio = s / prev.s;
      return { s, x: fx - (fx - prev.x) * ratio, y: fy - (fy - prev.y) * ratio };
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const fx = e.clientX - rect.left;
      const fy = e.clientY - rect.top;
      const fator = e.deltaY < 0 ? 1.14 : 0.88;
      setTx((prev) => {
        const s = Math.max(escalaMinRef.current, Math.min(escalaMaxRef.current, prev.s * fator));
        const ratio = s / prev.s;
        return { s, x: fx - (fx - prev.x) * ratio, y: fy - (fy - prev.y) * ratio };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function ponteiroParaNorm(clientX, clientY) {
    const img = imgRef.current;
    if (!img) return null;
    const rect = img.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [
      Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    ];
  }

  function onPointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gestosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (gestosRef.current.size === 2) {
      const pts = [...gestosRef.current.values()];
      pinchRef.current = {
        dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
        cx: (pts[0].x + pts[1].x) / 2,
        cy: (pts[0].y + pts[1].y) / 2,
      };
      pintandoRef.current = false;
      tracoAtualRef.current = [];
      rectInicioRef.current = null;
      setRetanguloPreview(null);
      reguaInicioRef.current = null;
      setReguaPreview(null);
      tokenDragRef.current = null;
      setArrastandoToken(null);
      return;
    }

    if (podeEditarNevoa && (ferramenta === "revelar" || ferramenta === "cobrir")) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (!p || !maskCanvasRef.current) return;
      pintandoRef.current = true;
      tracoAtualRef.current = [p];
      desenharTracoNaMascara(maskCanvasRef.current.getContext("2d"), dim.w, dim.h, ferramenta, raio, [p]);
      comporNuvens();
      return;
    }

    if (podeEditarNevoa && (ferramenta === "rect-revelar" || ferramenta === "rect-cobrir")) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (!p) return;
      const modo = ferramenta === "rect-cobrir" ? "cobrir" : "revelar";
      rectInicioRef.current = { x: p[0], y: p[1], modo };
      setRetanguloPreview({ x1: p[0], y1: p[1], x2: p[0], y2: p[1], modo });
      return;
    }

    if (ferramenta === "regua") {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (!p) return;
      reguaInicioRef.current = { x: p[0], y: p[1] };
      setReguaPreview({ x1: p[0], y1: p[1], x2: p[0], y2: p[1] });
      return;
    }

    if (podeEditarNevoa && ferramenta === "ping") {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) aoPing?.(p[0], p[1]);
      return;
    }

    if (podeEditarNevoa && ferramenta === "grupo") {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) aoMoverGrupo?.(p[0], p[1]);
      return;
    }

    if (podeColocarPin && ferramenta === "pin") {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) aoAdicionarPin?.(p[0], p[1]);
    }
  }

  function onPointerMove(e) {
    if (!gestosRef.current.has(e.pointerId)) return;
    const ant = gestosRef.current.get(e.pointerId);
    const atu = { x: e.clientX, y: e.clientY };
    gestosRef.current.set(e.pointerId, atu);

    if (tokenDragRef.current && tokenDragRef.current.pointerId === e.pointerId) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) {
        tokenDragRef.current.x = p[0];
        tokenDragRef.current.y = p[1];
        setArrastandoToken({ id: tokenDragRef.current.id, x: p[0], y: p[1] });
      }
      return;
    }

    if (gestosRef.current.size === 2 && pinchRef.current && containerRef.current) {
      const pts = [...gestosRef.current.values()];
      const novaDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ncx = (pts[0].x + pts[1].x) / 2;
      const ncy = (pts[0].y + pts[1].y) / 2;
      const rect = containerRef.current.getBoundingClientRect();
      const fx = ncx - rect.left;
      const fy = ncy - rect.top;
      const dx = ncx - pinchRef.current.cx;
      const dy = ncy - pinchRef.current.cy;
      const fator = pinchRef.current.dist > 0 ? novaDist / pinchRef.current.dist : 1;
      setTx((prev) => {
        const s = Math.max(escalaMinRef.current, Math.min(escalaMaxRef.current, prev.s * fator));
        const ratio = s / prev.s;
        return { s, x: fx - (fx - prev.x) * ratio + dx, y: fy - (fy - prev.y) * ratio + dy };
      });
      pinchRef.current = { dist: novaDist, cx: ncx, cy: ncy };
      return;
    }

    if (pintandoRef.current && podeEditarNevoa && (ferramenta === "revelar" || ferramenta === "cobrir")) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (!p || !maskCanvasRef.current) return;
      const ultimo = tracoAtualRef.current[tracoAtualRef.current.length - 1];
      if (!ultimo || Math.hypot(p[0] - ultimo[0], p[1] - ultimo[1]) >= 0.006) {
        tracoAtualRef.current.push(p);
        desenharTracoNaMascara(
          maskCanvasRef.current.getContext("2d"),
          dim.w,
          dim.h,
          ferramenta,
          raio,
          ultimo ? [ultimo, p] : [p]
        );
        comporNuvens();
      }
      return;
    }

    if (rectInicioRef.current) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) {
        setRetanguloPreview({ x1: rectInicioRef.current.x, y1: rectInicioRef.current.y, x2: p[0], y2: p[1], modo: rectInicioRef.current.modo });
      }
      return;
    }

    if (reguaInicioRef.current) {
      const p = ponteiroParaNorm(e.clientX, e.clientY);
      if (p) setReguaPreview({ x1: reguaInicioRef.current.x, y1: reguaInicioRef.current.y, x2: p[0], y2: p[1] });
      return;
    }

    if (ferramenta === "mover" || (!podeEditarNevoa && ferramenta !== "pin" && ferramenta !== "regua")) {
      setTx((t) => ({ ...t, x: t.x + (atu.x - ant.x), y: t.y + (atu.y - ant.y) }));
    }
  }

  function onPointerUp(e) {
    gestosRef.current.delete(e.pointerId);
    if (gestosRef.current.size < 2) pinchRef.current = null;

    if (tokenDragRef.current && tokenDragRef.current.pointerId === e.pointerId) {
      const { id, x, y } = tokenDragRef.current;
      tokenDragRef.current = null;
      setArrastandoToken(null);
      aoMoverToken?.(id, x, y);
      return;
    }

    if (pintandoRef.current) {
      pintandoRef.current = false;
      const pts = tracoAtualRef.current;
      tracoAtualRef.current = [];
      if (pts.length > 0 && aoFinalizarTraco) {
        aoFinalizarTraco({ tipo: "pincel", modo: ferramenta, raio, pontos: pts });
      }
    }

    if (rectInicioRef.current) {
      const r = retanguloPreview;
      rectInicioRef.current = null;
      setRetanguloPreview(null);
      if (r && Math.abs(r.x2 - r.x1) >= 0.008 && Math.abs(r.y2 - r.y1) >= 0.008 && aoFinalizarTraco) {
        aoFinalizarTraco({
          tipo: "retangulo",
          modo: r.modo,
          x1: Math.min(r.x1, r.x2),
          y1: Math.min(r.y1, r.y2),
          x2: Math.max(r.x1, r.x2),
          y2: Math.max(r.y1, r.y2),
        });
      }
    }

    if (reguaInicioRef.current) {
      reguaInicioRef.current = null;
      setReguaPreview(null);
    }
  }

  function onTokenPointerDown(e, token) {
    if (!podeEditarNevoa || ferramenta !== "mover") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.stopPropagation();
    containerRef.current?.setPointerCapture?.(e.pointerId);
    gestosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tokenDragRef.current = { id: token.id, x: token.x, y: token.y, pointerId: e.pointerId };
    setArrastandoToken({ id: token.id, x: token.x, y: token.y });
  }

  if (!mapa) return null;

  const invS = 1 / Math.max(0.08, tx.s);
  const mostrarGrupo = mapa.grupo && (podeEditarNevoa || mapa.grupo.visivel);
  const pinsVisiveis = (mapa.pins || []).filter((p) => podeEditarNevoa || p.visivel);
  const tokensVisiveis = (mapa.tokens || []).filter((t) => podeEditarNevoa || t.visivel);

  let reguaInfo = null;
  if (reguaPreview && dim.w && dim.h) {
    const dxQ = (reguaPreview.x2 - reguaPreview.x1) * 24;
    const dyQ = (reguaPreview.y2 - reguaPreview.y1) * (24 * (dim.h / dim.w));
    const quad = Math.hypot(dxQ, dyQ);
    reguaInfo = {
      quad: quad.toFixed(1).replace(/\.0$/, ""),
      metros: (quad * 1.5).toFixed(1).replace(/\.0$/, ""),
      pes: Math.round(quad * 5),
    };
  }

  return (
    <div className="mapa-container">
      <div
        ref={containerRef}
        className={`mapa-palco modo-${ferramenta}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="mapa-camada-zoom"
          style={{ transform: `translate(${tx.x}px, ${tx.y}px) scale(${tx.s})` }}
        >
          <img
            ref={imgRef}
            src={mapa.imagemUrl}
            alt={mapa.nome}
            className="mapa-imagem"
            onLoad={(e) => aplicarDimensoes(e.currentTarget)}
            draggable={false}
          />
          {mostrarGrade && <div className="mapa-grade" aria-hidden="true" />}

          {/* Somente o Mestre usa a camada de nuvens local semitransparente; o jogador já recebe a névoa 100% opaca do servidor! */}
          {ehMestre && (
            <canvas
              ref={canvasRef}
              width={dim.w || 100}
              height={dim.h || 100}
              className="mapa-nevoa-canvas"
              style={{ opacity: verComoJogador ? 1 : 0.54, filter: "blur(3px)" }}
            />
          )}

          {retanguloPreview && (
            <div
              className={`mapa-retangulo-preview ${retanguloPreview.modo === "cobrir" ? "is-cobrir" : ""}`}
              style={{
                left: `${Math.min(retanguloPreview.x1, retanguloPreview.x2) * 100}%`,
                top: `${Math.min(retanguloPreview.y1, retanguloPreview.y2) * 100}%`,
                width: `${Math.abs(retanguloPreview.x2 - retanguloPreview.x1) * 100}%`,
                height: `${Math.abs(retanguloPreview.y2 - retanguloPreview.y1) * 100}%`,
              }}
            />
          )}

          {reguaPreview && (
            <>
              <svg className="mapa-regua-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                <line
                  x1={reguaPreview.x1 * 1000}
                  y1={reguaPreview.y1 * 1000}
                  x2={reguaPreview.x2 * 1000}
                  y2={reguaPreview.y2 * 1000}
                  stroke="#d8ab54"
                  strokeWidth={Math.max(2, 4 * invS)}
                  strokeDasharray="10 8"
                />
              </svg>
              {reguaInfo && (
                <div
                  className="mapa-regua-label"
                  style={{
                    left: `${((reguaPreview.x1 + reguaPreview.x2) / 2) * 100}%`,
                    top: `${((reguaPreview.y1 + reguaPreview.y2) / 2) * 100}%`,
                    transform: `translate(-50%, -140%) scale(${invS})`,
                  }}
                >
                  {reguaInfo.quad} q · {reguaInfo.metros}m ({reguaInfo.pes}ft)
                </div>
              )}
            </>
          )}

          {mostrarGrupo && (
            <div
              className={`mapa-grupo ${!mapa.grupo.visivel ? "is-oculto" : ""}`}
              style={{
                left: `${mapa.grupo.x * 100}%`,
                top: `${mapa.grupo.y * 100}%`,
                transform: `translate(-50%, -50%) scale(${invS})`,
              }}
              title="Posição do grupo"
            >
              <Icone nome="grupo" tamanho={18} />
            </div>
          )}

          {tokensVisiveis.map((t) => {
            const drag = arrastandoToken?.id === t.id;
            const lx = drag ? arrastandoToken.x : t.x;
            const ly = drag ? arrastandoToken.y : t.y;
            return (
              <div
                key={t.id}
                className={`mapa-token ${!t.visivel ? "is-oculto" : ""} ${podeEditarNevoa && ferramenta === "mover" ? "is-draggable" : ""}`}
                style={{
                  left: `${lx * 100}%`,
                  top: `${ly * 100}%`,
                  background: t.cor || "#8a222b",
                  transform: `translate(-50%, -50%) scale(${invS})`,
                }}
                onPointerDown={(e) => onTokenPointerDown(e, t)}
                title={t.nome}
              >
                <span>{(t.sigla || t.nome || "?").slice(0, 3).toUpperCase()}</span>
                <small>{t.nome}</small>
              </div>
            );
          })}

          {/* Alfinetes / Ícones / Anotações Colaborativos (clicáveis!) */}
          {pinsVisiveis.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`mapa-pin mapa-pin-btn ${p.visivel ? "" : "is-oculto"}`}
              style={{
                left: `${p.x * 100}%`,
                top: `${p.y * 100}%`,
                "--pin-cor": p.cor || "#d8ab54",
                transform: `translate(-50%, -100%) scale(${invS})`,
                transformOrigin: "bottom center",
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); aoClicarPin?.(p); }}
              title={p.rotulo}
            >
              <span className="mapa-pin-bolha">
                <Icone nome={p.icone || "pin"} tamanho={15} />
              </span>
              <span className="mapa-pin-rotulo">{p.rotulo}</span>
            </button>
          ))}

          {ping && ping.mapaId === mapa.id && (
            <div
              style={{
                position: "absolute",
                left: `${ping.x * 100}%`,
                top: `${ping.y * 100}%`,
                transform: `translate(-50%, -50%) scale(${invS})`,
                pointerEvents: "none",
              }}
            >
              <div className="mapa-ping" />
            </div>
          )}
        </div>

        <div className="mapa-zoom-controles" onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" className="hud-btn-icon" onClick={() => aplicarZoom(tx.s * 1.25)} aria-label="Aumentar zoom">+</button>
          <button type="button" className="hud-btn-icon" onClick={() => aplicarZoom(tx.s * 0.8)} aria-label="Diminuir zoom">−</button>
          <button type="button" className="hud-btn-icon" onClick={() => centralizar()} aria-label="Centralizar mapa">
            <Icone nome="mover" tamanho={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
