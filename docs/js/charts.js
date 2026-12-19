/* ==========================================================================
   Atlas da Educação Rural do Cariri — Infográficos SVG Animados Nativos
   Zero CDN JS externa | Zero cálculos derivados | Traço de Giz & Multi-Hue
   ========================================================================== */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function isDark() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function isReducedMotion() {
    if (document.documentElement.dataset.reducedMotion === 'true') return true;
    return typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function palette() {
    if (isDark()) {
      return Object.freeze({
        text: '#e8dfb8',
        muted: '#b8c7ad',
        grid: 'rgba(184, 199, 173, 0.16)',
        axis: 'rgba(184, 199, 173, 0.35)',
        surface: '#1f2e28',
        base: '#47c9c4',
        ativas: '#9ec447',
        novas: '#6ad49b',
        paralisadas: '#f2c44d',
        extintas: '#f26450',
        matriculas: '#f2b838',
        docentes: '#3ec4c0',
        razao: '#f58634',
        cmpA: '#3ec4c0',
        cmpB: '#f58634',
        multiHue: Object.freeze(['#38b5b2', '#82bd42', '#e5bd3b', '#f28735', '#f26450']),
      });
    }
    return Object.freeze({
      text: '#1d2822',
      muted: '#415247',
      grid: 'rgba(65, 82, 71, 0.14)',
      axis: 'rgba(65, 82, 71, 0.36)',
      surface: '#fbfcf6',
      base: '#1c7a7a',
      ativas: '#4c631c',
      novas: '#2b7a52',
      paralisadas: '#d99814',
      extintas: '#c42f2b',
      matriculas: '#d97f14',
      docentes: '#187a7c',
      razao: '#d45316',
      cmpA: '#187a7c',
      cmpB: '#d45316',
      multiHue: Object.freeze(['#228a8d', '#4c7a2c', '#c99b18', '#dc6a18', '#c42f2b']),
    });
  }

  function metricColor(key, pal) {
    switch (key) {
      case 'qtd_escolas_na_base': return pal.base;
      case 'ativas_no_ano': return pal.ativas;
      case 'novas_escolas': return pal.novas;
      case 'paralisadas_no_ano': return pal.paralisadas;
      case 'extintas_no_ano': return pal.extintas;
      case 'total_matriculas': return pal.matriculas;
      case 'total_docentes': return pal.docentes;
      case 'razao_aluno_docente': return pal.razao;
      default: return pal.ativas;
    }
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function clearEl(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function fmt(v, decimals) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    const d = decimals || 0;
    return Number(v).toLocaleString('pt-BR', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function fmtCompact(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    if (Math.abs(v) >= 1000) {
      return `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`;
    }
    return fmt(v, 0);
  }

  function animateStroke(pathNode) {
    if (isReducedMotion()) return;
    try {
      const len = typeof pathNode.getTotalLength === 'function' ? Math.ceil(pathNode.getTotalLength()) : 800;
      pathNode.style.setProperty('--dash-len', String(len));
      pathNode.setAttribute('stroke-dasharray', String(len));
      pathNode.setAttribute('stroke-dashoffset', String(len));
      pathNode.classList.add('chalk-path', 'is-animating');
    } catch (_) {
      // Fallback estático seguro
    }
  }

  function ensureTooltip(container) {
    let tt = container.querySelector('.floating-tooltip');
    if (!tt) {
      tt = document.createElement('div');
      tt.className = 'floating-tooltip';
      tt.setAttribute('role', 'tooltip');
      tt.hidden = true;
      container.appendChild(tt);
    }
    return tt;
  }

  function showChartTooltip(container, tt, titleText, rows, clientX, clientY) {
    clearEl(tt);
    const h = document.createElement('div');
    h.className = 'tt-title';
    h.textContent = titleText;
    tt.appendChild(h);

    for (const [label, val] of rows) {
      const r = document.createElement('div');
      r.className = 'tt-row';
      const k = document.createElement('span');
      k.textContent = label;
      const v = document.createElement('span');
      v.className = 'tt-val';
      v.textContent = val;
      r.appendChild(k);
      r.appendChild(v);
      tt.appendChild(r);
    }

    tt.hidden = false;
    const rect = container.getBoundingClientRect();
    const tRect = tt.getBoundingClientRect();
    let left = clientX - rect.left + 14;
    let top = clientY - rect.top - 14;
    if (left + tRect.width > rect.width - 8) {
      left = Math.max(8, clientX - rect.left - tRect.width - 14);
    }
    if (top + tRect.height > rect.height - 8) {
      top = Math.max(8, rect.height - tRect.height - 8);
    }
    if (top < 6) top = 6;
    tt.style.left = `${Math.round(left)}px`;
    tt.style.top = `${Math.round(top)}px`;
  }

  function linePathFromPoints(points) {
    let d = '';
    let open = false;
    for (const pt of points) {
      if (pt.val === null || pt.val === undefined || Number.isNaN(pt.val)) {
        open = false;
        continue;
      }
      d += `${open ? 'L' : 'M'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      open = true;
    }
    return d;
  }

  // -------------------------------------------------------------------------
  // 1. BENTO SPARKLINES (2016–2025) — TRAÇO DE GIZ ANIMADO
  // -------------------------------------------------------------------------
  function renderBentoSparklines(container, series, metricMeta, activeYear, opts) {
    if (!container) return;
    const onSelectYear = opts && typeof opts.onSelectYear === 'function' ? opts.onSelectYear : () => {};
    const pal = palette();
    const W = 440;
    const H = 158;
    const padL = 42;
    const padR = 16;
    const padT = 22;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': `Série histórica 2016 a 2025 de ${metricMeta.label}`,
    });

    const vals = series.map((r) => r[metricMeta.key]).filter((v) => v !== null && v !== undefined);
    const maxV = vals.length ? Math.max(...vals) : 1;
    const minV = vals.length ? Math.min(0, ...vals) : 0;
    const span = Math.max(1e-6, maxV - minV);
    const color = metricColor(metricMeta.key, pal);

    const xFor = (idx) => padL + (series.length > 1 ? (idx * plotW) / (series.length - 1) : plotW * 0.5);
    const yFor = (val) => padT + plotH - ((val - minV) / span) * plotH;

    // Gridlines horizontais (3 níveis)
    for (let i = 0; i <= 2; i += 1) {
      const y = padT + (plotH * i) / 2;
      const tickVal = maxV - (span * i) / 2;
      svg.appendChild(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1),
        stroke: pal.grid, 'stroke-width': '1',
      }));
      const lbl = svgEl('text', {
        x: padL - 6, y: (y + 3).toFixed(1), 'text-anchor': 'end',
        'font-family': 'var(--font-mono)', 'font-size': '9.5', fill: pal.muted,
      });
      lbl.textContent = metricMeta.decimals ? fmt(tickVal, 1) : fmtCompact(Math.round(tickVal));
      svg.appendChild(lbl);
    }

    const pts = series.map((r, i) => ({
      ano: r.ano,
      val: r[metricMeta.key],
      row: r,
      x: xFor(i),
      y: r[metricMeta.key] !== null && r[metricMeta.key] !== undefined ? yFor(r[metricMeta.key]) : padT + plotH,
    }));

    // Área sutil sob a curva
    const validPts = pts.filter((p) => p.val !== null && p.val !== undefined);
    if (validPts.length > 1) {
      const areaD = `${linePathFromPoints(pts)}L${validPts[validPts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)}L${validPts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)}Z`;
      svg.appendChild(svgEl('path', {
        d: areaD,
        fill: color,
        'fill-opacity': isDark() ? '0.16' : '0.12',
      }));
    }

    // Linha principal
    const lineD = linePathFromPoints(pts);
    if (lineD) {
      const pathNode = svgEl('path', {
        d: lineD,
        fill: 'none',
        stroke: color,
        'stroke-width': '2.6',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });
      svg.appendChild(pathNode);
      animateStroke(pathNode);
    }

    // Pontos e eixo X clicáveis
    for (const pt of pts) {
      const isActive = pt.ano === activeYear;
      if (isActive) {
        svg.appendChild(svgEl('line', {
          x1: pt.x.toFixed(1), y1: padT, x2: pt.x.toFixed(1), y2: padT + plotH,
          stroke: color, 'stroke-width': '1.2', 'stroke-dasharray': '3 3', 'stroke-opacity': '0.75',
        }));
      }

      if (pt.val !== null && pt.val !== undefined) {
        const dot = svgEl('circle', {
          cx: pt.x.toFixed(1),
          cy: pt.y.toFixed(1),
          r: isActive ? '5.2' : '3.3',
          fill: isActive ? pal.razao : color,
          stroke: pal.surface,
          'stroke-width': isActive ? '2' : '1.4',
        });
        svg.appendChild(dot);

        if (isActive) {
          const valLbl = svgEl('text', {
            x: Math.min(W - padR - 14, Math.max(padL + 14, pt.x)).toFixed(1),
            y: Math.max(13, pt.y - 9).toFixed(1),
            'text-anchor': 'middle',
            'font-family': 'var(--font-mono)',
            'font-size': '10.5',
            'font-weight': '700',
            fill: color,
          });
          valLbl.textContent = fmt(pt.val, metricMeta.decimals);
          svg.appendChild(valLbl);
        }
      }

      // Alvo de clique/hover acessível por coluna de ano
      const colW = plotW / Math.max(1, series.length);
      const hit = svgEl('rect', {
        x: (pt.x - colW * 0.5).toFixed(1),
        y: padT - 4,
        width: colW.toFixed(1),
        height: (plotH + 22).toFixed(1),
        fill: 'transparent',
        cursor: 'pointer',
        tabindex: '0',
        role: 'button',
        'aria-label': `Ano ${pt.ano}: ${metricMeta.label} = ${fmt(pt.val, metricMeta.decimals)}`,
      });

      hit.addEventListener('pointerenter', (ev) => {
        showChartTooltip(
          container,
          tt,
          `Ano ${pt.ano}`,
          [
            [metricMeta.shortLabel, fmt(pt.val, metricMeta.decimals)],
            ['Ativas', fmt(pt.row.ativas_no_ano, 0)],
            ['Extintas no ano', `${fmt(pt.row.extintas_no_ano, 0)} (${pt.row.houve_extintas_no_ano})`],
          ],
          ev.clientX,
          ev.clientY
        );
      });
      hit.addEventListener('pointermove', (ev) => {
        showChartTooltip(
          container,
          tt,
          `Ano ${pt.ano}`,
          [
            [metricMeta.shortLabel, fmt(pt.val, metricMeta.decimals)],
            ['Ativas', fmt(pt.row.ativas_no_ano, 0)],
            ['Extintas no ano', `${fmt(pt.row.extintas_no_ano, 0)} (${pt.row.houve_extintas_no_ano})`],
          ],
          ev.clientX,
          ev.clientY
        );
      });
      hit.addEventListener('pointerleave', () => { tt.hidden = true; });
      hit.addEventListener('click', () => onSelectYear(pt.ano));
      hit.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelectYear(pt.ano);
        }
      });
      svg.appendChild(hit);

      if (pt.ano === 2016 || pt.ano === 2019 || pt.ano === 2021 || pt.ano === 2023 || pt.ano === 2025 || isActive) {
        const xLbl = svgEl('text', {
          x: pt.x.toFixed(1),
          y: (H - 7).toFixed(1),
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': isActive ? '10' : '9',
          'font-weight': isActive ? '700' : '500',
          fill: isActive ? color : pal.muted,
        });
        xLbl.textContent = String(pt.ano);
        svg.appendChild(xLbl);
      }
    }

    container.appendChild(svg);
  }

  // -------------------------------------------------------------------------
  // 2. FLUXO ANUAL DA DÉCADA (LINHAS BASE/ATIVAS + BARRAS NOVAS/PARALIS./EXTINTAS)
  // -------------------------------------------------------------------------
  function renderDecadeFlowChart(container, series, opts) {
    if (!container) return;
    const isRegional = Boolean(opts && opts.isRegional);
    const activeYear = opts && opts.activeYear;
    const onSelectYear = opts && typeof opts.onSelectYear === 'function' ? opts.onSelectYear : () => {};
    const pal = palette();

    const W = 960;
    const H = 340;
    const padL = 52;
    const padR = 24;
    const padT = 34;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': 'Infográfico de fluxo anual de escolas na base, ativas, novas, paralisadas e extintas',
    });

    const maxAll = Math.max(
      10,
      ...series.map((r) => Math.max(
        r.qtd_escolas_na_base || 0,
        r.ativas_no_ano || 0,
        r.novas_escolas || 0,
        r.paralisadas_no_ano || 0,
        r.extintas_no_ano || 0
      ))
    );
    const yMax = Math.ceil(maxAll * 1.12);
    const colW = plotW / Math.max(1, series.length);
    const xCenter = (i) => padL + colW * (i + 0.5);
    const yFor = (v) => padT + plotH - (v / yMax) * plotH;

    // Grid horizontal
    const steps = 4;
    for (let i = 0; i <= steps; i += 1) {
      const y = padT + (plotH * i) / steps;
      const v = Math.round(yMax - (yMax * i) / steps);
      svg.appendChild(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1),
        stroke: pal.grid, 'stroke-width': '1',
      }));
      const lbl = svgEl('text', {
        x: padL - 8, y: (y + 3.5).toFixed(1), 'text-anchor': 'end',
        'font-family': 'var(--font-mono)', 'font-size': '10.5', fill: pal.muted,
      });
      lbl.textContent = fmt(v, 0);
      svg.appendChild(lbl);
    }

    // Barras agrupadas de eventos: novas, paralisadas, extintas
    const barW = Math.min(14, Math.max(6, colW * 0.17));
    series.forEach((r, i) => {
      const cx = xCenter(i);
      if (r.ano === activeYear) {
        svg.appendChild(svgEl('rect', {
          x: (padL + i * colW + 3).toFixed(1),
          y: padT,
          width: (colW - 6).toFixed(1),
          height: plotH,
          rx: 4,
          fill: pal.ativas,
          'fill-opacity': '0.09',
        }));
      }

      const bars = [
        { val: r.novas_escolas || 0, dx: -barW * 1.15, color: pal.novas },
        { val: r.paralisadas_no_ano || 0, dx: 0, color: pal.paralisadas },
        { val: r.extintas_no_ano || 0, dx: barW * 1.15, color: pal.extintas },
      ];

      for (const b of bars) {
        const h = (b.val / yMax) * plotH;
        const y = padT + plotH - h;
        svg.appendChild(svgEl('rect', {
          x: (cx + b.dx - barW * 0.5).toFixed(1),
          y: y.toFixed(1),
          width: barW.toFixed(1),
          height: Math.max(0, h).toFixed(1),
          rx: 2,
          fill: b.color,
          'fill-opacity': '0.88',
        }));
      }

      // Anotações factuais dos picos 73 (2021) e 81 (2025) e linha de base 2016
      if (isRegional && (r.ano === 2021 || r.ano === 2025)) {
        const ey = yFor(r.extintas_no_ano);
        const tag = svgEl('text', {
          x: (cx + barW * 1.15).toFixed(1),
          y: Math.max(18, ey - 7).toFixed(1),
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': '10.5',
          'font-weight': '700',
          fill: pal.extintas,
        });
        tag.textContent = `Pico ${r.extintas_no_ano}`;
        svg.appendChild(tag);
      }
      if (isRegional && r.ano === 2020) {
        const note20 = svgEl('text', {
          x: cx.toFixed(1),
          y: (padT + plotH - 6).toFixed(1),
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': '9',
          'font-weight': '700',
          fill: pal.paralisadas,
        });
        note20.textContent = '0 novas';
        svg.appendChild(note20);
      }

      // Eixo X (anos)
      const xLbl = svgEl('text', {
        x: cx.toFixed(1),
        y: (H - 12).toFixed(1),
        'text-anchor': 'middle',
        'font-family': 'var(--font-mono)',
        'font-size': '11',
        'font-weight': r.ano === activeYear ? '700' : '600',
        fill: r.ano === activeYear ? pal.ativas : pal.text,
      });
      xLbl.textContent = String(r.ano);
      svg.appendChild(xLbl);
    });

    // Linhas Base e Ativas
    const basePts = series.map((r, i) => ({ x: xCenter(i), y: yFor(r.qtd_escolas_na_base || 0), val: r.qtd_escolas_na_base }));
    const activePts = series.map((r, i) => ({ x: xCenter(i), y: yFor(r.ativas_no_ano || 0), val: r.ativas_no_ano }));

    const basePath = svgEl('path', {
      d: linePathFromPoints(basePts),
      fill: 'none',
      stroke: pal.base,
      'stroke-width': '2.6',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    svg.appendChild(basePath);
    animateStroke(basePath);

    const activePath = svgEl('path', {
      d: linePathFromPoints(activePts),
      fill: 'none',
      stroke: pal.ativas,
      'stroke-width': '3',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    svg.appendChild(activePath);
    animateStroke(activePath);

    // Marcadores das linhas + coluna interativa
    series.forEach((r, i) => {
      const cx = xCenter(i);
      svg.appendChild(svgEl('circle', {
        cx: cx.toFixed(1), cy: yFor(r.qtd_escolas_na_base || 0).toFixed(1), r: '4',
        fill: pal.base, stroke: pal.surface, 'stroke-width': '1.5',
      }));
      svg.appendChild(svgEl('circle', {
        cx: cx.toFixed(1), cy: yFor(r.ativas_no_ano || 0).toFixed(1), r: '4.4',
        fill: pal.ativas, stroke: pal.surface, 'stroke-width': '1.6',
      }));

      const hit = svgEl('rect', {
        x: (padL + i * colW).toFixed(1),
        y: padT,
        width: colW.toFixed(1),
        height: plotH,
        fill: 'transparent',
        cursor: 'pointer',
        tabindex: '0',
        role: 'button',
        'aria-label': `Ano ${r.ano}: Base ${r.qtd_escolas_na_base}, Ativas ${r.ativas_no_ano}, Novas ${r.novas_escolas}, Paralisadas ${r.paralisadas_no_ano}, Extintas ${r.extintas_no_ano}`,
      });

      const showTt = (ev) => {
        showChartTooltip(
          container,
          tt,
          `Censo ${r.ano}`,
          [
            ['Escolas na base', fmt(r.qtd_escolas_na_base, 0)],
            ['Ativas no ano', fmt(r.ativas_no_ano, 0)],
            ['Novas escolas', `${fmt(r.novas_escolas, 0)} (${r.houve_novas_escolas})`],
            ['Paralisadas', `${fmt(r.paralisadas_no_ano, 0)} (${r.houve_paralisadas_no_ano})`],
            ['Extintas', `${fmt(r.extintas_no_ano, 0)} (${r.houve_extintas_no_ano})`],
          ],
          ev.clientX,
          ev.clientY
        );
      };

      hit.addEventListener('pointerenter', showTt);
      hit.addEventListener('pointermove', showTt);
      hit.addEventListener('pointerleave', () => { tt.hidden = true; });
      hit.addEventListener('click', () => onSelectYear(r.ano));
      hit.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelectYear(r.ano);
        }
      });
      svg.appendChild(hit);
    });

    container.appendChild(svg);
  }

  // -------------------------------------------------------------------------
  // 3. COMPARADOR LADO A LADO DE 2 MUNICÍPIOS (ZERO CÁLCULOS DERIVADOS)
  // -------------------------------------------------------------------------
  function renderMunicipalityCompareChart(container, seriesA, seriesB, nameA, nameB, metricMeta) {
    if (!container) return;
    const pal = palette();
    const W = 940;
    const H = 260;
    const padL = 56;
    const padR = 26;
    const padT = 34;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': `Comparativo de ${metricMeta.label} entre ${nameA} e ${nameB} (2016–2025)`,
    });

    // Legenda superior dentro do SVG
    const legG = svgEl('g', { transform: `translate(${padL}, 16)` });
    legG.appendChild(svgEl('rect', { x: 0, y: -9, width: 12, height: 4, rx: 2, fill: pal.cmpA }));
    const tA = svgEl('text', { x: 18, y: -4, 'font-size': '11.5', 'font-weight': '700', fill: pal.text });
    tA.textContent = nameA;
    legG.appendChild(tA);

    legG.appendChild(svgEl('rect', { x: 220, y: -9, width: 12, height: 4, rx: 2, fill: pal.cmpB }));
    const tB = svgEl('text', { x: 238, y: -4, 'font-size': '11.5', 'font-weight': '700', fill: pal.text });
    tB.textContent = nameB;
    legG.appendChild(tB);
    svg.appendChild(legG);

    const allVals = [...seriesA, ...seriesB]
      .map((r) => r[metricMeta.key])
      .filter((v) => v !== null && v !== undefined && !Number.isNaN(v));
    const maxV = allVals.length ? Math.max(...allVals) * 1.12 : 10;
    const minV = allVals.length ? Math.min(0, ...allVals) : 0;
    const span = Math.max(1e-6, maxV - minV);

    const n = Math.max(seriesA.length, seriesB.length);
    const xFor = (i) => padL + (n > 1 ? (i * plotW) / (n - 1) : plotW * 0.5);
    const yFor = (v) => padT + plotH - ((v - minV) / span) * plotH;

    for (let i = 0; i <= 3; i += 1) {
      const y = padT + (plotH * i) / 3;
      const v = maxV - (span * i) / 3;
      svg.appendChild(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1),
        stroke: pal.grid, 'stroke-width': '1',
      }));
      const lbl = svgEl('text', {
        x: padL - 8, y: (y + 3.5).toFixed(1), 'text-anchor': 'end',
        'font-family': 'var(--font-mono)', 'font-size': '10', fill: pal.muted,
      });
      lbl.textContent = metricMeta.decimals ? fmt(v, 1) : fmt(Math.round(v), 0);
      svg.appendChild(lbl);
    }

    const ptsA = seriesA.map((r, i) => ({
      ano: r.ano, val: r[metricMeta.key],
      x: xFor(i), y: r[metricMeta.key] != null ? yFor(r[metricMeta.key]) : padT + plotH,
    }));
    const ptsB = seriesB.map((r, i) => ({
      ano: r.ano, val: r[metricMeta.key],
      x: xFor(i), y: r[metricMeta.key] != null ? yFor(r[metricMeta.key]) : padT + plotH,
    }));

    const pA = svgEl('path', {
      d: linePathFromPoints(ptsA),
      fill: 'none', stroke: pal.cmpA, 'stroke-width': '2.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    const pB = svgEl('path', {
      d: linePathFromPoints(ptsB),
      fill: 'none', stroke: pal.cmpB, 'stroke-width': '2.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    svg.appendChild(pA);
    svg.appendChild(pB);
    animateStroke(pA);
    animateStroke(pB);

    const colW = plotW / Math.max(1, n);
    for (let i = 0; i < n; i += 1) {
      const a = ptsA[i];
      const b = ptsB[i];
      const ano = (a && a.ano) || (b && b.ano);
      const x = xFor(i);

      if (a && a.val != null) {
        svg.appendChild(svgEl('circle', {
          cx: x.toFixed(1), cy: a.y.toFixed(1), r: '4', fill: pal.cmpA, stroke: pal.surface, 'stroke-width': '1.5',
        }));
      }
      if (b && b.val != null) {
        svg.appendChild(svgEl('circle', {
          cx: x.toFixed(1), cy: b.y.toFixed(1), r: '4', fill: pal.cmpB, stroke: pal.surface, 'stroke-width': '1.5',
        }));
      }

      const xLbl = svgEl('text', {
        x: x.toFixed(1), y: (H - 10).toFixed(1), 'text-anchor': 'middle',
        'font-family': 'var(--font-mono)', 'font-size': '10.5', fill: pal.text,
      });
      xLbl.textContent = String(ano);
      svg.appendChild(xLbl);

      const hit = svgEl('rect', {
        x: (x - colW * 0.5).toFixed(1), y: padT, width: colW.toFixed(1), height: plotH,
        fill: 'transparent', cursor: 'pointer',
      });
      const showTt = (ev) => {
        showChartTooltip(
          container,
          tt,
          `${metricMeta.shortLabel} · ${ano}`,
          [
            [nameA, fmt(a ? a.val : null, metricMeta.decimals)],
            [nameB, fmt(b ? b.val : null, metricMeta.decimals)],
          ],
          ev.clientX,
          ev.clientY
        );
      };
      hit.addEventListener('pointerenter', showTt);
      hit.addEventListener('pointermove', showTt);
      hit.addEventListener('pointerleave', () => { tt.hidden = true; });
      svg.appendChild(hit);
    }

    container.appendChild(svg);
  }

  // -------------------------------------------------------------------------
  // 4. MATRÍCULAS & DOCENTES — PAINEL DUPLO SINCRONIZADO (CROSSHAIR)
  // -------------------------------------------------------------------------
  function renderPeopleDualChart(container, series, activeYear, opts) {
    if (!container) return;
    const onSelectYear = opts && typeof opts.onSelectYear === 'function' ? opts.onSelectYear : () => {};
    const pal = palette();
    const W = 680;
    const H = 320;
    const padL = 62;
    const padR = 20;
    const plotW = W - padL - padR;

    const topPanel = { y0: 26, h: 112 };
    const botPanel = { y0: 174, h: 112 };

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': 'Série sincronizada de matrículas e docentes de 2016 a 2025',
    });

    const xFor = (i) => padL + (series.length > 1 ? (i * plotW) / (series.length - 1) : plotW * 0.5);

    function drawSubPanel(panel, key, title, color) {
      const vals = series.map((r) => r[key] || 0);
      const maxV = Math.max(1, ...vals) * 1.1;
      const minV = Math.max(0, Math.min(...vals) * 0.85);
      const span = Math.max(1e-6, maxV - minV);
      const yFor = (v) => panel.y0 + panel.h - ((v - minV) / span) * panel.h;

      const ttl = svgEl('text', {
        x: padL, y: panel.y0 - 8, 'font-size': '11.5', 'font-weight': '700', fill: color,
      });
      ttl.textContent = title;
      svg.appendChild(ttl);

      for (let i = 0; i <= 2; i += 1) {
        const y = panel.y0 + (panel.h * i) / 2;
        const v = maxV - (span * i) / 2;
        svg.appendChild(svgEl('line', {
          x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1), stroke: pal.grid,
        }));
        const lbl = svgEl('text', {
          x: padL - 8, y: (y + 3.5).toFixed(1), 'text-anchor': 'end',
          'font-family': 'var(--font-mono)', 'font-size': '10', fill: pal.muted,
        });
        lbl.textContent = fmt(Math.round(v), 0);
        svg.appendChild(lbl);
      }

      const pts = series.map((r, i) => ({ x: xFor(i), y: yFor(r[key] || 0), val: r[key], ano: r.ano }));
      const pathNode = svgEl('path', {
        d: linePathFromPoints(pts),
        fill: 'none', stroke: color, 'stroke-width': '2.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      });
      svg.appendChild(pathNode);
      animateStroke(pathNode);

      for (const pt of pts) {
        svg.appendChild(svgEl('circle', {
          cx: pt.x.toFixed(1), cy: pt.y.toFixed(1),
          r: pt.ano === activeYear ? '5' : '3.5',
          fill: color, stroke: pal.surface, 'stroke-width': '1.6',
        }));
      }
    }

    drawSubPanel(topPanel, 'total_matriculas', 'Total de Matrículas (2016–2025)', pal.matriculas);
    drawSubPanel(botPanel, 'total_docentes', 'Total de Docentes (2016–2025)', pal.docentes);

    const crosshair = svgEl('line', {
      x1: 0, y1: topPanel.y0, x2: 0, y2: botPanel.y0 + botPanel.h,
      stroke: pal.ativas, 'stroke-width': '1.4', 'stroke-dasharray': '4 3', visibility: 'hidden',
    });
    svg.appendChild(crosshair);

    const colW = plotW / Math.max(1, series.length);
    series.forEach((r, i) => {
      const x = xFor(i);
      const xLbl = svgEl('text', {
        x: x.toFixed(1), y: (H - 8).toFixed(1), 'text-anchor': 'middle',
        'font-family': 'var(--font-mono)', 'font-size': '10.5',
        'font-weight': r.ano === activeYear ? '700' : '500',
        fill: r.ano === activeYear ? pal.ativas : pal.text,
      });
      xLbl.textContent = String(r.ano);
      svg.appendChild(xLbl);

      const hit = svgEl('rect', {
        x: (x - colW * 0.5).toFixed(1), y: topPanel.y0, width: colW.toFixed(1),
        height: (botPanel.y0 + botPanel.h - topPanel.y0).toFixed(1),
        fill: 'transparent', cursor: 'pointer',
      });
      const onMove = (ev) => {
        crosshair.setAttribute('x1', x.toFixed(1));
        crosshair.setAttribute('x2', x.toFixed(1));
        crosshair.setAttribute('visibility', 'visible');
        showChartTooltip(
          container,
          tt,
          `Ano ${r.ano}`,
          [
            ['Matrículas', fmt(r.total_matriculas, 0)],
            ['Docentes', fmt(r.total_docentes, 0)],
            ['Razão al./doc.', fmt(r.razao_aluno_docente, 2)],
          ],
          ev.clientX,
          ev.clientY
        );
      };
      hit.addEventListener('pointerenter', onMove);
      hit.addEventListener('pointermove', onMove);
      hit.addEventListener('pointerleave', () => {
        crosshair.setAttribute('visibility', 'hidden');
        tt.hidden = true;
      });
      hit.addEventListener('click', () => onSelectYear(r.ano));
      svg.appendChild(hit);
    });

    container.appendChild(svg);
  }

  // -------------------------------------------------------------------------
  // 5. RAZÃO ALUNOS / DOCENTE (2016–2025)
  // -------------------------------------------------------------------------
  function renderRatioChart(container, series, activeYear, opts) {
    if (!container) return;
    const isRegional = Boolean(opts && opts.isRegional);
    const onSelectYear = opts && typeof opts.onSelectYear === 'function' ? opts.onSelectYear : () => {};
    const pal = palette();
    const W = 480;
    const H = 320;
    const padL = 48;
    const padR = 22;
    const padT = 30;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': 'Série decenal da razão alunos por docente de 2016 a 2025',
    });

    const validVals = series.map((r) => r.razao_aluno_docente).filter((v) => v != null && !Number.isNaN(v));
    const maxV = validVals.length ? Math.max(...validVals) * 1.08 : 20;
    const minV = validVals.length ? Math.max(0, Math.min(...validVals) * 0.88) : 0;
    const span = Math.max(1e-6, maxV - minV);

    const xFor = (i) => padL + (series.length > 1 ? (i * plotW) / (series.length - 1) : plotW * 0.5);
    const yFor = (v) => padT + plotH - ((v - minV) / span) * plotH;

    for (let i = 0; i <= 4; i += 1) {
      const y = padT + (plotH * i) / 4;
      const v = maxV - (span * i) / 4;
      svg.appendChild(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1), stroke: pal.grid,
      }));
      const lbl = svgEl('text', {
        x: padL - 7, y: (y + 3.5).toFixed(1), 'text-anchor': 'end',
        'font-family': 'var(--font-mono)', 'font-size': '10', fill: pal.muted,
      });
      lbl.textContent = fmt(v, 1);
      svg.appendChild(lbl);
    }

    const pts = series.map((r, i) => ({
      ano: r.ano, val: r.razao_aluno_docente, row: r,
      x: xFor(i), y: r.razao_aluno_docente != null ? yFor(r.razao_aluno_docente) : padT + plotH,
    }));

    const validPts = pts.filter((p) => p.val != null);
    if (validPts.length > 1) {
      const areaD = `${linePathFromPoints(pts)}L${validPts[validPts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)}L${validPts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)}Z`;
      svg.appendChild(svgEl('path', {
        d: areaD, fill: pal.razao, 'fill-opacity': isDark() ? '0.18' : '0.13',
      }));
    }

    const pathNode = svgEl('path', {
      d: linePathFromPoints(pts),
      fill: 'none', stroke: pal.razao, 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    svg.appendChild(pathNode);
    animateStroke(pathNode);

    const colW = plotW / Math.max(1, series.length);
    for (const pt of pts) {
      if (pt.val != null) {
        svg.appendChild(svgEl('circle', {
          cx: pt.x.toFixed(1), cy: pt.y.toFixed(1),
          r: pt.ano === activeYear ? '5.4' : '3.8',
          fill: pt.ano === 2021 && isRegional ? pal.extintas : pal.razao,
          stroke: pal.surface, 'stroke-width': '1.7',
        }));

        if ((isRegional && (pt.ano === 2021 || pt.ano === 2024 || pt.ano === 2025)) || pt.ano === activeYear) {
          const valLbl = svgEl('text', {
            x: Math.min(W - padR - 12, Math.max(padL + 12, pt.x)).toFixed(1),
            y: (pt.y - 9).toFixed(1),
            'text-anchor': 'middle',
            'font-family': 'var(--font-mono)',
            'font-size': '10',
            'font-weight': '700',
            fill: pt.ano === 2021 && isRegional ? pal.extintas : pal.razao,
          });
          valLbl.textContent = fmt(pt.val, 2);
          svg.appendChild(valLbl);
        }
      }

      const xLbl = svgEl('text', {
        x: pt.x.toFixed(1), y: (H - 10).toFixed(1), 'text-anchor': 'middle',
        'font-family': 'var(--font-mono)', 'font-size': '10',
        'font-weight': pt.ano === activeYear ? '700' : '500',
        fill: pt.ano === activeYear ? pal.razao : pal.muted,
      });
      xLbl.textContent = String(pt.ano).slice(2);
      svg.appendChild(xLbl);

      const hit = svgEl('rect', {
        x: (pt.x - colW * 0.5).toFixed(1), y: padT, width: colW.toFixed(1), height: plotH,
        fill: 'transparent', cursor: 'pointer',
      });
      const onMove = (ev) => {
        showChartTooltip(
          container,
          tt,
          `Razão Al./Doc. · ${pt.ano}`,
          [
            ['Razão', fmt(pt.val, 2)],
            ['Matrículas', fmt(pt.row.total_matriculas, 0)],
            ['Docentes', fmt(pt.row.total_docentes, 0)],
          ],
          ev.clientX,
          ev.clientY
        );
      };
      hit.addEventListener('pointerenter', onMove);
      hit.addEventListener('pointermove', onMove);
      hit.addEventListener('pointerleave', () => { tt.hidden = true; });
      hit.addEventListener('click', () => onSelectYear(pt.ano));
      svg.appendChild(hit);
    }

    container.appendChild(svg);
  }

  // -------------------------------------------------------------------------
  // 6. DISPERSÃO MUNICIPAL (DOCENTES × MATRÍCULAS, COR = RAZÃO PRONTA, ZERO REGRESSÃO)
  // -------------------------------------------------------------------------
  function renderScatterChart(container, legendHost, yearRows, selectedMun, opts) {
    if (!container) return;
    const onSelectMun = opts && typeof opts.onSelectMun === 'function' ? opts.onSelectMun : () => {};
    const pal = palette();
    const W = 940;
    const H = 340;
    const padL = 66;
    const padR = 30;
    const padT = 26;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    clearEl(container);
    const tt = ensureTooltip(container);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': 'Gráfico de dispersão municipal: Docentes no eixo horizontal por Matrículas no eixo vertical, colorido pela Razão Alunos por Docente',
    });

    const maxX = Math.max(10, ...yearRows.map((r) => r.total_docentes || 0)) * 1.1;
    const maxY = Math.max(10, ...yearRows.map((r) => r.total_matriculas || 0)) * 1.1;

    const xFor = (v) => padL + (v / maxX) * plotW;
    const yFor = (v) => padT + plotH - (v / maxY) * plotH;

    // Classificador multi-hue de 5 classes pela razão pronta
    const ratioValues = yearRows.map((r) => r.razao_aluno_docente);
    const classifier = globalThis.AtlasCaririMap.buildQuantileClassifier(ratioValues, 2, false);

    if (legendHost) {
      clearEl(legendHost);
      for (const item of classifier.legend) {
        const span = document.createElement('span');
        span.className = 'leg-item';
        const sw = document.createElement('i');
        sw.className = 'leg-swatch';
        sw.style.backgroundColor = item.color;
        span.appendChild(sw);
        span.appendChild(document.createTextNode(item.label));
        legendHost.appendChild(span);
      }
    }

    // Grid X e Y
    for (let i = 0; i <= 4; i += 1) {
      const y = padT + (plotH * i) / 4;
      const vy = Math.round(maxY - (maxY * i) / 4);
      svg.appendChild(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1), stroke: pal.grid,
      }));
      const yLbl = svgEl('text', {
        x: padL - 8, y: (y + 3.5).toFixed(1), 'text-anchor': 'end',
        'font-family': 'var(--font-mono)', 'font-size': '10', fill: pal.muted,
      });
      yLbl.textContent = fmt(vy, 0);
      svg.appendChild(yLbl);

      const x = padL + (plotW * i) / 4;
      const vx = Math.round((maxX * i) / 4);
      svg.appendChild(svgEl('line', {
        x1: x.toFixed(1), y1: padT, x2: x.toFixed(1), y2: padT + plotH, stroke: pal.grid,
      }));
      const xLbl = svgEl('text', {
        x: x.toFixed(1), y: (padT + plotH + 17).toFixed(1), 'text-anchor': 'middle',
        'font-family': 'var(--font-mono)', 'font-size': '10', fill: pal.muted,
      });
      xLbl.textContent = fmt(vx, 0);
      svg.appendChild(xLbl);
    }

    // Títulos dos eixos
    const xAxisTitle = svgEl('text', {
      x: (padL + plotW * 0.5).toFixed(1), y: (H - 8).toFixed(1), 'text-anchor': 'middle',
      'font-size': '11.5', 'font-weight': '700', fill: pal.muted,
    });
    xAxisTitle.textContent = 'Total de Docentes no Município';
    svg.appendChild(xAxisTitle);

    const yAxisTitle = svgEl('text', {
      x: 16, y: (padT + plotH * 0.5).toFixed(1), 'text-anchor': 'middle',
      transform: `rotate(-90 16 ${(padT + plotH * 0.5).toFixed(1)})`,
      'font-size': '11.5', 'font-weight': '700', fill: pal.muted,
    });
    yAxisTitle.textContent = 'Total de Matrículas';
    svg.appendChild(yAxisTitle);

    // Pontos municipais (sem linha de tendência / regressão!)
    const sorted = yearRows.slice().sort((a, b) => (b.ativas_no_ano || 0) - (a.ativas_no_ano || 0));
    for (const r of sorted) {
      const cx = xFor(r.total_docentes || 0);
      const cy = yFor(r.total_matriculas || 0);
      const isSel = selectedMun !== null && Number(r.co_municipio) === Number(selectedMun);
      const radius = isSel ? 9 : Math.max(5.5, Math.min(11, 4.5 + Math.sqrt(r.ativas_no_ano || 0) * 1.1));
      const fill = classifier.colorFor(r.razao_aluno_docente);

      const dot = svgEl('circle', {
        cx: cx.toFixed(1),
        cy: cy.toFixed(1),
        r: radius.toFixed(1),
        fill,
        'fill-opacity': isSel ? '1' : '0.88',
        stroke: isSel ? pal.text : pal.surface,
        'stroke-width': isSel ? '2.6' : '1.4',
        cursor: 'pointer',
        tabindex: '0',
        role: 'button',
        'aria-label': `${r.no_municipio}: ${fmt(r.total_docentes, 0)} docentes, ${fmt(r.total_matriculas, 0)} matrículas, razão ${fmt(r.razao_aluno_docente, 2)}`,
      });

      const showTt = (ev) => {
        showChartTooltip(
          container,
          tt,
          `${r.no_municipio} (${r.ano})`,
          [
            ['Matrículas', fmt(r.total_matriculas, 0)],
            ['Docentes', fmt(r.total_docentes, 0)],
            ['Razão al./doc.', fmt(r.razao_aluno_docente, 2)],
            ['Escolas ativas', fmt(r.ativas_no_ano, 0)],
          ],
          ev.clientX,
          ev.clientY
        );
      };

      dot.addEventListener('pointerenter', showTt);
      dot.addEventListener('pointermove', showTt);
      dot.addEventListener('pointerleave', () => { tt.hidden = true; });
      dot.addEventListener('click', () => onSelectMun(Number(r.co_municipio)));
      dot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelectMun(Number(r.co_municipio));
        }
      });
      svg.appendChild(dot);

      if (isSel || (r.total_matriculas || 0) >= maxY * 0.45) {
        const lbl = svgEl('text', {
          x: (cx + radius + 4).toFixed(1),
          y: (cy + 3.5).toFixed(1),
          'font-size': '10',
          'font-weight': isSel ? '700' : '600',
          fill: pal.text,
          'pointer-events': 'none',
        });
        lbl.textContent = r.no_municipio;
        svg.appendChild(lbl);
      }
    }

    container.appendChild(svg);
  }

  Object.defineProperty(globalThis, 'AtlasCaririCharts', {
    value: Object.freeze({
      renderBentoSparklines,
      renderDecadeFlowChart,
      renderMunicipalityCompareChart,
      renderPeopleDualChart,
      renderRatioChart,
      renderScatterChart,
    }),
    writable: false,
    configurable: false,
    enumerable: false,
  });
})();
