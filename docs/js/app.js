/* ==========================================================================
   Atlas da Educação Rural do Cariri (2016–2025) — Orquestrador da Versão 4
   Zero novos cálculos | Zero globais de dados | Zero CDN JS | DOM/CSV Blindados
   ========================================================================== */
(() => {
  'use strict';

  const YEARS = Object.freeze([2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  const PAGE_SIZE = 50;

  const METRICS = Object.freeze({
    ativas_no_ano: Object.freeze({
      key: 'ativas_no_ano',
      label: 'Escolas Ativas no Ano',
      shortLabel: 'Ativas',
      decimals: 0,
      zeroSeparated: false,
      barColorVar: 'var(--stat-ativas)',
    }),
    qtd_escolas_na_base: Object.freeze({
      key: 'qtd_escolas_na_base',
      label: 'Escolas na Base',
      shortLabel: 'Base',
      decimals: 0,
      zeroSeparated: false,
      barColorVar: 'var(--stat-docentes)',
    }),
    novas_escolas: Object.freeze({
      key: 'novas_escolas',
      label: 'Novas Escolas no Ano',
      shortLabel: 'Novas',
      decimals: 0,
      zeroSeparated: true,
      barColorVar: 'var(--stat-ativas)',
    }),
    paralisadas_no_ano: Object.freeze({
      key: 'paralisadas_no_ano',
      label: 'Paralisadas no Ano',
      shortLabel: 'Paralisadas',
      decimals: 0,
      zeroSeparated: true,
      barColorVar: 'var(--stat-paralisadas)',
    }),
    extintas_no_ano: Object.freeze({
      key: 'extintas_no_ano',
      label: 'Extintas no Ano',
      shortLabel: 'Extintas',
      decimals: 0,
      zeroSeparated: true,
      barColorVar: 'var(--stat-extintas)',
    }),
    total_matriculas: Object.freeze({
      key: 'total_matriculas',
      label: 'Total de Matrículas',
      shortLabel: 'Matrículas',
      decimals: 0,
      zeroSeparated: false,
      barColorVar: 'var(--stat-matriculas)',
    }),
    total_docentes: Object.freeze({
      key: 'total_docentes',
      label: 'Total de Docentes',
      shortLabel: 'Docentes',
      decimals: 0,
      zeroSeparated: false,
      barColorVar: 'var(--stat-docentes)',
    }),
    razao_aluno_docente: Object.freeze({
      key: 'razao_aluno_docente',
      label: 'Razão Alunos / Docente',
      shortLabel: 'Al./Doc.',
      decimals: 2,
      zeroSeparated: false,
      barColorVar: 'var(--stat-razao)',
    }),
  });

  const DEP_LABELS = Object.freeze({
    1: 'Federal',
    2: 'Estadual',
    3: 'Municipal',
    4: 'Privada',
  });

  const LOC_LABELS = Object.freeze({
    1: 'Urbana',
    2: 'Rural',
  });

  const SIT_LABELS = Object.freeze({
    1: 'Em Atividade',
    2: 'Paralisada',
    3: 'Extinta',
    4: 'Extinta Anos Ant.',
  });

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function esc(value) {
    return escapeHtml(value);
  }

  function csvCell(value) {
    const raw = String(value === null || value === undefined ? '' : value);
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${neutralized.replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [headers.map(csvCell).join(';')];
    for (const row of rows) {
      lines.push(row.map(csvCell).join(';'));
    }
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function fmt(v, decimals) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    const d = decimals || 0;
    return Number(v).toLocaleString('pt-BR', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function clearEl(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function isReducedMotion() {
    if (document.documentElement.dataset.reducedMotion === 'true') return true;
    return typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function announce(message) {
    const sr = document.getElementById('sr-announcer');
    if (!sr) return;
    sr.textContent = '';
    setTimeout(() => { sr.textContent = message; }, 20);
  }

  const counterTimers = new WeakMap();
  const counterValues = new WeakMap();

  function animateCounter(node, targetValue, decimals) {
    if (!node) return;
    const prevRaf = counterTimers.get(node);
    if (prevRaf) cancelAnimationFrame(prevRaf);

    if (targetValue === null || targetValue === undefined || Number.isNaN(targetValue)) {
      node.textContent = '—';
      counterValues.delete(node);
      return;
    }

    const endVal = Number(targetValue);
    const startVal = counterValues.has(node) ? counterValues.get(node) : endVal;
    counterValues.set(node, endVal);

    if (isReducedMotion() || startVal === endVal) {
      node.textContent = fmt(endVal, decimals);
      return;
    }

    const duration = 380;
    const t0 = performance.now();

    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const curr = startVal + (endVal - startVal) * eased;
      node.textContent = fmt(decimals ? curr : Math.round(curr), decimals);
      if (p < 1) {
        counterTimers.set(node, requestAnimationFrame(step));
      } else {
        node.textContent = fmt(endVal, decimals);
      }
    }

    counterTimers.set(node, requestAnimationFrame(step));
  }

  async function loadJsonResource(scriptId, fallbackUrl) {
    const inlineEl = document.getElementById(scriptId);
    if (inlineEl && inlineEl.textContent && inlineEl.textContent.trim().length > 2) {
      return JSON.parse(inlineEl.textContent);
    }
    const resp = await fetch(fallbackUrl, { cache: 'no-cache' });
    if (!resp.ok) {
      throw new Error(`Falha ao carregar ${fallbackUrl} (${resp.status})`);
    }
    return resp.json();
  }

  // Estado encapsulado (zero variáveis globais vazadas)
  const state = {
    view: 'workspace',
    year: 2025,
    metric: 'ativas_no_ano',
    pinnedMun: null,
    hoveredMun: null,
    isPlaying: false,
    playTimer: null,
    rankingQuery: '',
    fluxoScope: 'ALL',
    fluxoWindow: 'FULL',
    cmpMunA: 2304202, // Crato
    cmpMunB: 2307304, // Juazeiro do Norte
    cmpMetric: 'ativas_no_ano',
    pessoasScope: 'ALL',
    pessoasYear: 2025,
    catSearch: '',
    catAno: 'ALL',
    catMun: 'ALL',
    catSit: 'ALL',
    catDep: 'ALL',
    catLoc: 'ALL',
    catPage: 1,
    catFiltered: [],
  };

  let data = null;
  let mapView = null;
  const regionalByYear = new Map();
  const municipalByYear = new Map();
  const municipalSeriesByCode = new Map();
  const munNameByCode = new Map();

  function indexData(payload) {
    data = payload;
    regionalByYear.clear();
    municipalByYear.clear();
    municipalSeriesByCode.clear();
    munNameByCode.clear();

    for (const m of payload.municipios) {
      munNameByCode.set(Number(m.co_municipio), m.no_municipio);
      municipalSeriesByCode.set(Number(m.co_municipio), []);
    }

    for (const r of payload.regional_anual) {
      regionalByYear.set(Number(r.ano), r);
    }

    for (const r of payload.municipal_anual) {
      const y = Number(r.ano);
      const c = Number(r.co_municipio);
      if (!municipalByYear.has(y)) municipalByYear.set(y, []);
      municipalByYear.get(y).push(r);
      if (!municipalSeriesByCode.has(c)) municipalSeriesByCode.set(c, []);
      municipalSeriesByCode.get(c).push(r);
    }

    for (const arr of municipalSeriesByCode.values()) {
      arr.sort((a, b) => a.ano - b.ano);
    }
  }

  function populateSelects() {
    const munsSorted = data.municipios.slice().sort((a, b) => a.no_municipio.localeCompare(b.no_municipio, 'pt-BR'));

    const fillMunSelect = (selectEl, includeAll) => {
      if (!selectEl) return;
      clearEl(selectEl);
      if (includeAll) {
        selectEl.appendChild(new Option('Todo o Cariri (29 municípios)', 'ALL'));
      }
      for (const m of munsSorted) {
        selectEl.appendChild(new Option(m.no_municipio, String(m.co_municipio)));
      }
    };

    fillMunSelect(document.getElementById('sel-mun-global'), true);
    fillMunSelect(document.getElementById('sel-fluxo-scope'), true);
    fillMunSelect(document.getElementById('sel-pessoas-scope'), true);
    fillMunSelect(document.getElementById('cat-mun'), true);
    fillMunSelect(document.getElementById('sel-cmp-a'), false);
    fillMunSelect(document.getElementById('sel-cmp-b'), false);

    const cmpA = document.getElementById('sel-cmp-a');
    const cmpB = document.getElementById('sel-cmp-b');
    if (cmpA) cmpA.value = String(state.cmpMunA);
    if (cmpB) cmpB.value = String(state.cmpMunB);

    const catAno = document.getElementById('cat-ano');
    const pesYear = document.getElementById('sel-pessoas-year');
    if (catAno) {
      clearEl(catAno);
      catAno.appendChild(new Option('Todos (2016–2025)', 'ALL'));
      for (const y of YEARS.slice().reverse()) {
        catAno.appendChild(new Option(String(y), String(y)));
      }
    }
    if (pesYear) {
      clearEl(pesYear);
      for (const y of YEARS.slice().reverse()) {
        pesYear.appendChild(new Option(String(y), String(y)));
      }
      pesYear.value = String(state.pessoasYear);
    }

    const ticks = document.getElementById('year-ticks');
    if (ticks) {
      clearEl(ticks);
      for (const y of YEARS) {
        const sp = el('span', '', String(y));
        sp.dataset.tickYear = String(y);
        ticks.appendChild(sp);
      }
    }

    const metaTotal = document.getElementById('cat-total-meta');
    if (metaTotal && data.metadata) {
      metaTotal.textContent = fmt(data.metadata.total_registros_catalogo, 0);
    }
  }

  function applyFlagBadge(node, flagValue, variant) {
    if (!node) return;
    const isSim = String(flagValue).toUpperCase() === 'SIM';
    node.textContent = isSim ? 'SIM' : 'NAO';
    node.className = 'flag-badge';
    if (!isSim) {
      node.classList.add('flag-nao');
    } else if (variant === 'alert') {
      node.classList.add('flag-sim-alert');
    } else if (variant === 'olive') {
      node.classList.add('flag-sim-olive');
    } else {
      node.classList.add('flag-sim');
    }
  }

  function renderRankingWithFLIP() {
    const list = document.getElementById('bento-ranking-list');
    if (!list) return;
    const metricMeta = METRICS[state.metric];
    const yearRows = municipalByYear.get(state.year) || [];

    const oldRects = new Map();
    if (!isReducedMotion()) {
      for (const li of list.children) {
        if (li.dataset.code) {
          oldRects.set(li.dataset.code, li.getBoundingClientRect().top);
        }
      }
    }

    const query = state.rankingQuery.trim().toLowerCase();
    const filtered = yearRows
      .filter((r) => !query || r.no_municipio.toLowerCase().includes(query))
      .slice()
      .sort((a, b) => {
        const va = a[metricMeta.key] === null || a[metricMeta.key] === undefined ? -1 : Number(a[metricMeta.key]);
        const vb = b[metricMeta.key] === null || b[metricMeta.key] === undefined ? -1 : Number(b[metricMeta.key]);
        if (vb !== va) return vb - va;
        return a.no_municipio.localeCompare(b.no_municipio, 'pt-BR');
      });

    const maxVal = Math.max(1, ...filtered.map((r) => Number(r[metricMeta.key]) || 0));

    clearEl(list);
    const frag = document.createDocumentFragment();

    filtered.forEach((r, idx) => {
      const code = Number(r.co_municipio);
      const val = r[metricMeta.key];
      const pct = val != null && maxVal > 0 ? Math.max(0, Math.min(100, (Number(val) / maxVal) * 100)) : 0;

      const li = el('li', 'ranking-item');
      li.dataset.code = String(code);
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-pressed', String(state.pinnedMun === code));
      if (state.pinnedMun === code) li.classList.add('is-selected');
      if (state.hoveredMun === code) li.classList.add('is-hovered');

      const pos = el('span', 'rk-pos', String(idx + 1));
      const main = el('div', 'rk-main');
      const name = el('span', 'rk-name', r.no_municipio);
      const track = el('div', 'rk-bar-track');
      const fill = el('div', 'rk-bar-fill');
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.style.backgroundColor = metricMeta.barColorVar;
      track.appendChild(fill);
      main.appendChild(name);
      main.appendChild(track);

      const valNode = el('span', 'rk-val', fmt(val, metricMeta.decimals));

      li.appendChild(pos);
      li.appendChild(main);
      li.appendChild(valNode);

      li.addEventListener('pointerenter', () => {
        state.hoveredMun = code;
        if (mapView) mapView.setHovered(code);
        li.classList.add('is-hovered');
      });
      li.addEventListener('pointerleave', () => {
        if (state.hoveredMun === code) {
          state.hoveredMun = null;
          if (mapView) mapView.setHovered(null);
        }
        li.classList.remove('is-hovered');
      });
      li.addEventListener('click', () => selectMunicipality(code === state.pinnedMun ? null : code));
      li.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectMunicipality(code === state.pinnedMun ? null : code);
        }
      });

      frag.appendChild(li);
    });

    list.appendChild(frag);

    // FLIP smooth vertical reorder
    if (!isReducedMotion() && oldRects.size > 0) {
      for (const li of list.children) {
        const oldTop = oldRects.get(li.dataset.code);
        if (oldTop === undefined) continue;
        const newTop = li.getBoundingClientRect().top;
        const dy = oldTop - newTop;
        if (Math.abs(dy) > 1) {
          li.style.transform = `translateY(${dy.toFixed(1)}px)`;
          li.style.transition = 'none';
          requestAnimationFrame(() => {
            li.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
            li.style.transform = 'translateY(0)';
          });
        }
      }
    }
  }

  function syncRankingHover(code) {
    const list = document.getElementById('bento-ranking-list');
    if (!list) return;
    for (const li of list.children) {
      li.classList.toggle('is-hovered', code !== null && Number(li.dataset.code) === code);
    }
  }

  function renderWorkspace() {
    const metricMeta = METRICS[state.metric];
    const yearRows = municipalByYear.get(state.year) || [];

    const activeRecord = state.pinnedMun !== null
      ? yearRows.find((r) => Number(r.co_municipio) === state.pinnedMun)
      : regionalByYear.get(state.year);

    const activeSeries = state.pinnedMun !== null
      ? (municipalSeriesByCode.get(state.pinnedMun) || [])
      : data.regional_anual;

    // Cabeçalho do mapa & player
    const mapMetricTitle = document.getElementById('map-metric-title');
    const mapYearPill = document.getElementById('map-year-pill');
    const yearDisplay = document.getElementById('year-display');
    const yearSlider = document.getElementById('year-slider');
    if (mapMetricTitle) mapMetricTitle.textContent = metricMeta.label;
    if (mapYearPill) mapYearPill.textContent = String(state.year);
    if (yearDisplay) yearDisplay.textContent = String(state.year);
    if (yearSlider) yearSlider.value = String(state.year);

    const ticks = document.getElementById('year-ticks');
    if (ticks) {
      for (const sp of ticks.children) {
        sp.classList.toggle('is-active-tick', Number(sp.dataset.tickYear) === state.year);
      }
    }

    // Sincronizar seletor global de território & chip
    const selMunGlobal = document.getElementById('sel-mun-global');
    const chipPinned = document.getElementById('chip-pinned-mun');
    const chipLabel = document.getElementById('chip-pinned-label');
    if (selMunGlobal) selMunGlobal.value = state.pinnedMun !== null ? String(state.pinnedMun) : 'ALL';
    if (chipPinned && chipLabel) {
      if (state.pinnedMun !== null) {
        chipLabel.textContent = `Município fixado: ${munNameByCode.get(state.pinnedMun) || state.pinnedMun}`;
        chipPinned.hidden = false;
      } else {
        chipPinned.hidden = true;
      }
    }

    // Atualizar mapa vetorial SVG
    if (mapView) {
      mapView.update(yearRows, metricMeta, state.year, state.pinnedMun);
    }

    // Card A: KPIs animados
    const scopeTitle = document.getElementById('bento-scope-title');
    const scopeSub = document.getElementById('bento-scope-sub');
    const scopeBadge = document.getElementById('bento-scope-badge');
    if (state.pinnedMun !== null) {
      if (scopeTitle) scopeTitle.textContent = munNameByCode.get(state.pinnedMun) || String(state.pinnedMun);
      if (scopeSub) scopeSub.textContent = `Código IBGE ${state.pinnedMun} · Censo ${state.year}`;
      if (scopeBadge) scopeBadge.textContent = 'Município';
    } else {
      if (scopeTitle) scopeTitle.textContent = 'Região do Cariri';
      if (scopeSub) scopeSub.textContent = `29 municípios · Censo ${state.year}`;
      if (scopeBadge) scopeBadge.textContent = 'Regional';
    }

    if (activeRecord) {
      animateCounter(document.getElementById('kpi-val-base'), activeRecord.qtd_escolas_na_base, 0);
      animateCounter(document.getElementById('kpi-val-ativas'), activeRecord.ativas_no_ano, 0);
      animateCounter(document.getElementById('kpi-val-matriculas'), activeRecord.total_matriculas, 0);
      animateCounter(document.getElementById('kpi-val-docentes'), activeRecord.total_docentes, 0);
      animateCounter(document.getElementById('kpi-val-razao'), activeRecord.razao_aluno_docente, 2);

      // Card B: Ocorrências SIM/NAO prontas
      const evYear = document.getElementById('bento-events-year');
      if (evYear) evYear.textContent = String(state.year);

      applyFlagBadge(document.getElementById('flag-novas'), activeRecord.houve_novas_escolas, 'olive');
      applyFlagBadge(document.getElementById('flag-paralisadas'), activeRecord.houve_paralisadas_no_ano, 'warm');
      applyFlagBadge(document.getElementById('flag-extintas'), activeRecord.houve_extintas_no_ano, 'alert');

      animateCounter(document.getElementById('val-novas'), activeRecord.novas_escolas, 0);
      animateCounter(document.getElementById('val-paralisadas'), activeRecord.paralisadas_no_ano, 0);
      animateCounter(document.getElementById('val-extintas'), activeRecord.extintas_no_ano, 0);
    }

    const baseNote = document.getElementById('bento-baseline-note');
    if (baseNote) baseNote.hidden = state.year !== 2016;

    // Card C: Sparklines 2016–2025
    const sparkTitle = document.getElementById('spark-title');
    if (sparkTitle) {
      sparkTitle.textContent = `Série 2016–2025 · ${metricMeta.label}`;
    }
    globalThis.AtlasCaririCharts.renderBentoSparklines(
      document.getElementById('chart-bento-spark'),
      activeSeries,
      metricMeta,
      state.year,
      { onSelectYear: (y) => setYear(y) }
    );

    // Card D: Ranking com FLIP
    const rkBadge = document.getElementById('ranking-metric-badge');
    if (rkBadge) rkBadge.textContent = metricMeta.shortLabel;
    renderRankingWithFLIP();

    // Destaque nos 4 Marcos caso o ano/métrica corresponda
    document.querySelectorAll('.marco-card').forEach((card) => {
      const mYear = Number(card.dataset.year);
      const isMatch = mYear === state.year && state.pinnedMun === null;
      card.classList.toggle('active', isMatch);
    });
  }

  function renderFluxoView() {
    const isRegional = state.fluxoScope === 'ALL';
    const rawSeries = isRegional
      ? data.regional_anual
      : (municipalSeriesByCode.get(Number(state.fluxoScope)) || []);
    const series = state.fluxoWindow === 'POST_BASE'
      ? rawSeries.filter((r) => r.ano >= 2017)
      : rawSeries;

    const scopeLabel = isRegional
      ? 'Região do Cariri'
      : (munNameByCode.get(Number(state.fluxoScope)) || state.fluxoScope);

    const chartTitle = document.getElementById('fluxo-chart-title');
    if (chartTitle) {
      chartTitle.textContent = `Base, Ativas e Fluxo de Eventos — ${scopeLabel}`;
    }

    globalThis.AtlasCaririCharts.renderDecadeFlowChart(
      document.getElementById('chart-decade-flow'),
      series,
      {
        isRegional,
        activeYear: state.year,
        onSelectYear: (y) => {
          setYear(y);
          renderFluxoView();
        },
      }
    );

    // Tabela anual consolidada
    const tbody = document.getElementById('tbody-fluxo-anual');
    if (tbody) {
      clearEl(tbody);
      const frag = document.createDocumentFragment();
      for (const r of rawSeries) {
        const tr = el('tr', r.ano === state.year ? 'is-active-row' : '');
        tr.appendChild(el('td', 'tabular', r.ano));
        tr.appendChild(el('td', 'num', fmt(r.qtd_escolas_na_base, 0)));
        tr.appendChild(el('td', 'num num-warm', fmt(r.ativas_no_ano, 0)));
        tr.appendChild(el('td', 'num', fmt(r.novas_escolas, 0)));
        tr.appendChild(el('td', 'tabular', r.houve_novas_escolas));
        tr.appendChild(el('td', 'num', fmt(r.paralisadas_no_ano, 0)));
        tr.appendChild(el('td', 'tabular', r.houve_paralisadas_no_ano));
        tr.appendChild(el('td', 'num', fmt(r.extintas_no_ano, 0)));
        tr.appendChild(el('td', 'tabular', r.houve_extintas_no_ano));
        tr.appendChild(el('td', 'num', fmt(r.total_matriculas, 0)));
        tr.appendChild(el('td', 'num', fmt(r.total_docentes, 0)));
        tr.appendChild(el('td', 'num', fmt(r.razao_aluno_docente, 2)));
        frag.appendChild(tr);
      }
      tbody.appendChild(frag);
    }

    // Comparador de 2 Municípios (somente valores prontos)
    const seriesA = municipalSeriesByCode.get(Number(state.cmpMunA)) || [];
    const seriesB = municipalSeriesByCode.get(Number(state.cmpMunB)) || [];
    const nameA = munNameByCode.get(Number(state.cmpMunA)) || String(state.cmpMunA);
    const nameB = munNameByCode.get(Number(state.cmpMunB)) || String(state.cmpMunB);
    const cmpMeta = METRICS[state.cmpMetric];

    globalThis.AtlasCaririCharts.renderMunicipalityCompareChart(
      document.getElementById('chart-compare-muns'),
      seriesA,
      seriesB,
      nameA,
      nameB,
      cmpMeta
    );

    const thA = document.getElementById('th-cmp-a-val');
    const thAMat = document.getElementById('th-cmp-a-mat');
    const thADoc = document.getElementById('th-cmp-a-doc');
    const thB = document.getElementById('th-cmp-b-val');
    const thBMat = document.getElementById('th-cmp-b-mat');
    const thBDoc = document.getElementById('th-cmp-b-doc');
    if (thA) thA.textContent = `${nameA} (${cmpMeta.shortLabel})`;
    if (thAMat) thAMat.textContent = `${nameA} (Matr.)`;
    if (thADoc) thADoc.textContent = `${nameA} (Doc.)`;
    if (thB) thB.textContent = `${nameB} (${cmpMeta.shortLabel})`;
    if (thBMat) thBMat.textContent = `${nameB} (Matr.)`;
    if (thBDoc) thBDoc.textContent = `${nameB} (Doc.)`;

    const cmpBody = document.getElementById('tbody-compare-muns');
    if (cmpBody) {
      clearEl(cmpBody);
      const mapA = new Map(seriesA.map((r) => [r.ano, r]));
      const mapB = new Map(seriesB.map((r) => [r.ano, r]));
      const frag = document.createDocumentFragment();
      for (const y of YEARS) {
        const ra = mapA.get(y);
        const rb = mapB.get(y);
        const tr = el('tr', y === state.year ? 'is-active-row' : '');
        tr.appendChild(el('td', 'tabular', y));
        tr.appendChild(el('td', 'num num-warm', ra ? fmt(ra[cmpMeta.key], cmpMeta.decimals) : '—'));
        tr.appendChild(el('td', 'num', ra ? fmt(ra.total_matriculas, 0) : '—'));
        tr.appendChild(el('td', 'num', ra ? fmt(ra.total_docentes, 0) : '—'));
        tr.appendChild(el('td', 'num num-warm', rb ? fmt(rb[cmpMeta.key], cmpMeta.decimals) : '—'));
        tr.appendChild(el('td', 'num', rb ? fmt(rb.total_matriculas, 0) : '—'));
        tr.appendChild(el('td', 'num', rb ? fmt(rb.total_docentes, 0) : '—'));
        frag.appendChild(tr);
      }
      cmpBody.appendChild(frag);
    }
  }

  function renderPessoasView() {
    const isRegional = state.pessoasScope === 'ALL';
    const series = isRegional
      ? data.regional_anual
      : (municipalSeriesByCode.get(Number(state.pessoasScope)) || []);
    const scopeName = isRegional
      ? 'Região do Cariri'
      : (munNameByCode.get(Number(state.pessoasScope)) || state.pessoasScope);

    const dualTitle = document.getElementById('pessoas-dual-title');
    const ratioTitle = document.getElementById('pessoas-ratio-title');
    const scatterTitle = document.getElementById('scatter-title');
    if (dualTitle) dualTitle.textContent = `Matrículas & Docentes — ${scopeName} (2016–2025)`;
    if (ratioTitle) ratioTitle.textContent = `Razão Alunos / Docente — ${scopeName}`;
    if (scatterTitle) scatterTitle.textContent = `Dispersão Municipal · Docentes × Matrículas (${state.pessoasYear})`;

    globalThis.AtlasCaririCharts.renderPeopleDualChart(
      document.getElementById('chart-people-dual'),
      series,
      state.pessoasYear,
      {
        onSelectYear: (y) => {
          state.pessoasYear = y;
          const sel = document.getElementById('sel-pessoas-year');
          if (sel) sel.value = String(y);
          renderPessoasView();
        },
      }
    );

    globalThis.AtlasCaririCharts.renderRatioChart(
      document.getElementById('chart-people-ratio'),
      series,
      state.pessoasYear,
      {
        isRegional,
        onSelectYear: (y) => {
          state.pessoasYear = y;
          const sel = document.getElementById('sel-pessoas-year');
          if (sel) sel.value = String(y);
          renderPessoasView();
        },
      }
    );

    const yearRows = municipalByYear.get(state.pessoasYear) || [];
    const selectedMunCode = isRegional ? null : Number(state.pessoasScope);
    globalThis.AtlasCaririCharts.renderScatterChart(
      document.getElementById('chart-people-scatter'),
      document.getElementById('scatter-legend'),
      yearRows,
      selectedMunCode,
      {
        onSelectMun: (coMun) => {
          state.pessoasScope = Number(state.pessoasScope) === coMun ? 'ALL' : String(coMun);
          const sel = document.getElementById('sel-pessoas-scope');
          if (sel) sel.value = state.pessoasScope;
          renderPessoasView();
          announce(`Dispersão atualizada para ${state.pessoasScope === 'ALL' ? 'Todo o Cariri' : munNameByCode.get(coMun)}`);
        },
      }
    );
  }

  function filterCatalog() {
    const rows = data && data.catalogo && Array.isArray(data.catalogo.rows) ? data.catalogo.rows : [];
    const q = state.catSearch.trim().toLowerCase();
    const anoFilter = state.catAno === 'ALL' ? null : Number(state.catAno);
    const munFilter = state.catMun === 'ALL' ? null : Number(state.catMun);
    const sitFilter = state.catSit === 'ALL' ? null : Number(state.catSit);
    const depFilter = state.catDep === 'ALL' ? null : Number(state.catDep);
    const locFilter = state.catLoc === 'ALL' ? null : Number(state.catLoc);

    // cols: [0:ano, 1:co_municipio, 2:no_municipio, 3:co_entidade, 4:no_entidade,
    //        5:tp_dependencia, 6:tp_localizacao, 7:tp_situacao, 8:qt_funcionarios, 9:qt_mat_bas, 10:qt_doc_bas]
    state.catFiltered = rows.filter((r) => {
      if (anoFilter !== null && Number(r[0]) !== anoFilter) return false;
      if (munFilter !== null && Number(r[1]) !== munFilter) return false;
      if (sitFilter !== null && Number(r[7]) !== sitFilter) return false;
      if (depFilter !== null && Number(r[5]) !== depFilter) return false;
      if (locFilter !== null && Number(r[6]) !== locFilter) return false;
      if (q) {
        const name = String(r[4] || '').toLowerCase();
        const code = String(r[3] || '');
        if (!name.includes(q) && !code.includes(q)) return false;
      }
      return true;
    });

    state.catPage = 1;
    renderCatalogTable();
  }

  function renderCatalogTable() {
    const total = state.catFiltered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    state.catPage = Math.max(1, Math.min(totalPages, state.catPage));
    const start = (state.catPage - 1) * PAGE_SIZE;
    const slice = state.catFiltered.slice(start, start + PAGE_SIZE);

    const countEl = document.getElementById('cat-count');
    const pageInfo = document.getElementById('cat-page-info');
    const btnPrev = document.getElementById('cat-prev');
    const btnNext = document.getElementById('cat-next');

    if (countEl) {
      countEl.textContent = `${fmt(total, 0)} registro(s) encontrado(s) de ${fmt(data.catalogo.rows.length, 0)}`;
    }
    if (pageInfo) pageInfo.textContent = `Página ${state.catPage} de ${totalPages}`;
    if (btnPrev) btnPrev.disabled = state.catPage <= 1;
    if (btnNext) btnNext.disabled = state.catPage >= totalPages;

    const tbody = document.getElementById('tbody-catalog');
    if (!tbody) return;
    clearEl(tbody);

    if (slice.length === 0) {
      const tr = el('tr');
      const td = el('td', '', 'Nenhum registro corresponde aos filtros aplicados.');
      td.colSpan = 10;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const r of slice) {
      const tr = el('tr');
      tr.appendChild(el('td', 'tabular', r[0]));
      tr.appendChild(el('td', 'tabular', r[3]));
      tr.appendChild(el('td', '', r[4] || '—'));
      tr.appendChild(el('td', '', r[2] || '—'));
      tr.appendChild(el('td', '', DEP_LABELS[r[5]] || String(r[5] || '—')));
      tr.appendChild(el('td', '', LOC_LABELS[r[6]] || String(r[6] || '—')));

      const tdSit = el('td');
      const sitCode = Number(r[7]);
      const pill = el('span', `sit-pill sit-${sitCode}`, SIT_LABELS[sitCode] || String(r[7] || '—'));
      tdSit.appendChild(pill);
      tr.appendChild(tdSit);

      tr.appendChild(el('td', 'num num-warm', fmt(r[9], 0)));
      tr.appendChild(el('td', 'num', fmt(r[10], 0)));
      tr.appendChild(el('td', 'num', fmt(r[8], 0)));
      frag.appendChild(tr);
    }
    tbody.appendChild(frag);
  }

  function setView(viewName) {
    if (state.isPlaying && viewName !== 'workspace') {
      stopPlayback();
    }
    state.view = viewName;

    document.querySelectorAll('.nav-tab').forEach((tab) => {
      const active = tab.dataset.view === viewName;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('.view-panel').forEach((panel) => {
      const active = panel.id === `view-${viewName}`;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });

    renderCurrentView();
  }

  function renderCurrentView() {
    if (!data) return;
    if (state.view === 'workspace') renderWorkspace();
    else if (state.view === 'fluxo') renderFluxoView();
    else if (state.view === 'pessoas') renderPessoasView();
    else if (state.view === 'catalogo') renderCatalogTable();
  }

  function setYear(year, silent) {
    const clamped = Math.max(2016, Math.min(2025, Number(year)));
    state.year = clamped;
    renderWorkspace();
    if (!silent) {
      announce(`Ano atualizado para ${clamped}`);
    }
  }

  function selectMunicipality(code) {
    state.pinnedMun = code === null || code === 'ALL' ? null : Number(code);
    renderWorkspace();
    const label = state.pinnedMun !== null
      ? `Município fixado: ${munNameByCode.get(state.pinnedMun) || state.pinnedMun}`
      : 'Exibindo toda a Região do Cariri (29 municípios)';
    announce(label);
  }

  function startPlayback() {
    if (state.isPlaying) return;
    state.isPlaying = true;
    const btn = document.getElementById('btn-year-play');
    if (btn) {
      btn.setAttribute('aria-pressed', 'true');
      btn.textContent = '⏸';
      btn.title = 'Pausar reprodução da década';
    }
    if (state.year >= 2025) {
      setYear(2016, true);
    }
    state.playTimer = setInterval(() => {
      const next = state.year >= 2025 ? 2016 : state.year + 1;
      setYear(next, true);
    }, 1250);
  }

  function stopPlayback() {
    if (!state.isPlaying) return;
    state.isPlaying = false;
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    const btn = document.getElementById('btn-year-play');
    if (btn) {
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = '▶';
      btn.title = 'Reproduzir série 2016–2025';
    }
  }

  function setTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const btn = document.getElementById('btn-theme');
    const icon = document.getElementById('btn-theme-icon');
    const lbl = document.getElementById('btn-theme-label');
    if (btn) btn.setAttribute('aria-pressed', String(dark));
    if (icon) icon.textContent = dark ? '☀' : '☾';
    if (lbl) lbl.textContent = dark ? 'Claro' : 'Escuro';
    try {
      localStorage.setItem('atlas-cariri-theme', dark ? 'dark' : 'light');
    } catch (_) {
      // Armazenamento indisponível em modo restrito
    }
    renderCurrentView();
  }

  function setReducedMotion(enabled) {
    const flag = Boolean(enabled);
    document.documentElement.dataset.reducedMotion = flag ? 'true' : 'false';
    const btn = document.getElementById('btn-motion');
    const lbl = document.getElementById('btn-motion-label');
    if (btn) btn.setAttribute('aria-pressed', String(flag));
    if (lbl) lbl.textContent = flag ? 'Animações reduzidas' : 'Reduzir animações';
    if (flag && state.isPlaying) stopPlayback();
    try {
      localStorage.setItem('atlas-cariri-reduced-motion', flag ? 'true' : 'false');
    } catch (_) {
      // Ignorar se storage bloqueado
    }
    renderCurrentView();
  }

  function bindEvents() {
    // Abas das 4 Visões Operacionais
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => setView(tab.dataset.view));
    });

    // Tema Claro/Escuro & Redução de Movimento
    const btnTheme = document.getElementById('btn-theme');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
      });
    }

    const btnMotion = document.getElementById('btn-motion');
    if (btnMotion) {
      btnMotion.addEventListener('click', () => {
        setReducedMotion(document.documentElement.dataset.reducedMotion !== 'true');
      });
    }

    // Faixa Storytelling 4 Marcos
    const storyBanner = document.getElementById('story-banner');
    const btnToggleStory = document.getElementById('btn-toggle-story');
    const btnJump = document.getElementById('btn-jump-workspace');

    function setStoryCollapsed(collapsed) {
      if (!storyBanner || !btnToggleStory) return;
      storyBanner.classList.toggle('is-collapsed', collapsed);
      btnToggleStory.setAttribute('aria-expanded', String(!collapsed));
      btnToggleStory.textContent = collapsed ? 'Expandir 4 marcos ▼' : 'Recolher marcos ▲';
    }

    if (btnToggleStory) {
      btnToggleStory.addEventListener('click', () => {
        setStoryCollapsed(!storyBanner.classList.contains('is-collapsed'));
      });
    }

    if (btnJump) {
      btnJump.addEventListener('click', () => {
        setStoryCollapsed(true);
        setView('workspace');
        const ws = document.getElementById('view-workspace');
        if (ws) ws.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
    }

    document.querySelectorAll('.marco-card').forEach((card) => {
      card.addEventListener('click', () => {
        stopPlayback();
        const year = Number(card.dataset.year);
        const metric = card.dataset.metric;
        state.year = year;
        if (METRICS[metric]) {
          state.metric = metric;
          const selMetric = document.getElementById('sel-metric');
          if (selMetric) selMetric.value = metric;
        }
        state.pinnedMun = null;
        setView('workspace');
        const ws = document.getElementById('view-workspace');
        if (ws) ws.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        announce(`Marco ${year} aplicado: ${METRICS[state.metric].label}`);
      });
    });

    // Controles do Workspace (Visão 1)
    const selMetric = document.getElementById('sel-metric');
    if (selMetric) {
      selMetric.addEventListener('change', (ev) => {
        if (METRICS[ev.target.value]) {
          state.metric = ev.target.value;
          renderWorkspace();
        }
      });
    }

    const selMunGlobal = document.getElementById('sel-mun-global');
    if (selMunGlobal) {
      selMunGlobal.addEventListener('change', (ev) => {
        selectMunicipality(ev.target.value === 'ALL' ? null : Number(ev.target.value));
      });
    }

    const chipPinned = document.getElementById('chip-pinned-mun');
    if (chipPinned) {
      chipPinned.addEventListener('click', () => selectMunicipality(null));
    }

    const chkLabels = document.getElementById('chk-map-labels');
    if (chkLabels) {
      chkLabels.addEventListener('change', (ev) => {
        if (mapView) mapView.setLabelsVisible(ev.target.checked);
      });
    }

    document.getElementById('btn-zoom-in')?.addEventListener('click', () => mapView && mapView.zoomIn());
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => mapView && mapView.zoomOut());
    document.getElementById('btn-zoom-reset')?.addEventListener('click', () => mapView && mapView.resetView());

    // Player Temporal
    document.getElementById('btn-year-prev')?.addEventListener('click', () => {
      stopPlayback();
      setYear(state.year <= 2016 ? 2025 : state.year - 1);
    });
    document.getElementById('btn-year-next')?.addEventListener('click', () => {
      stopPlayback();
      setYear(state.year >= 2025 ? 2016 : state.year + 1);
    });
    document.getElementById('btn-year-play')?.addEventListener('click', () => {
      if (state.isPlaying) stopPlayback();
      else startPlayback();
    });
    document.getElementById('year-slider')?.addEventListener('input', (ev) => {
      stopPlayback();
      setYear(Number(ev.target.value));
    });

    // Filtro de ranking no Bento
    document.getElementById('bento-ranking-search')?.addEventListener('input', (ev) => {
      state.rankingQuery = ev.target.value;
      renderRankingWithFLIP();
    });

    // Mobile Bento Drawer
    const bentoDrawer = document.getElementById('bento-drawer');
    const btnOpenBento = document.getElementById('btn-mobile-bento');
    const btnCloseBento = document.getElementById('btn-close-bento');
    if (btnOpenBento && bentoDrawer) {
      btnOpenBento.addEventListener('click', () => {
        const open = !bentoDrawer.classList.contains('is-open');
        bentoDrawer.classList.toggle('is-open', open);
        btnOpenBento.setAttribute('aria-expanded', String(open));
      });
    }
    if (btnCloseBento && bentoDrawer) {
      btnCloseBento.addEventListener('click', () => {
        bentoDrawer.classList.remove('is-open');
        if (btnOpenBento) btnOpenBento.setAttribute('aria-expanded', 'false');
      });
    }

    // Visão 2 — Fluxo & Comparador
    document.getElementById('sel-fluxo-scope')?.addEventListener('change', (ev) => {
      state.fluxoScope = ev.target.value;
      renderFluxoView();
    });
    document.getElementById('sel-fluxo-window')?.addEventListener('change', (ev) => {
      state.fluxoWindow = ev.target.value;
      renderFluxoView();
    });
    document.getElementById('sel-cmp-a')?.addEventListener('change', (ev) => {
      state.cmpMunA = Number(ev.target.value);
      renderFluxoView();
    });
    document.getElementById('sel-cmp-b')?.addEventListener('change', (ev) => {
      state.cmpMunB = Number(ev.target.value);
      renderFluxoView();
    });
    document.getElementById('sel-cmp-metric')?.addEventListener('change', (ev) => {
      if (METRICS[ev.target.value]) {
        state.cmpMetric = ev.target.value;
        renderFluxoView();
      }
    });
    document.getElementById('btn-export-fluxo-csv')?.addEventListener('click', () => {
      const isRegional = state.fluxoScope === 'ALL';
      const rows = isRegional ? data.regional_anual : (municipalSeriesByCode.get(Number(state.fluxoScope)) || []);
      const scopeSlug = isRegional ? 'cariri' : String(state.fluxoScope);
      downloadCsv(
        `atlas_cariri_fluxo_${scopeSlug}_2016_2025.csv`,
        ['Ano', 'Escolas na Base', 'Ativas', 'Novas', 'Houve Novas', 'Paralisadas', 'Houve Paralisadas', 'Extintas', 'Houve Extintas', 'Matriculas', 'Docentes', 'Razao Aluno Docente'],
        rows.map((r) => [
          r.ano, r.qtd_escolas_na_base, r.ativas_no_ano, r.novas_escolas, r.houve_novas_escolas,
          r.paralisadas_no_ano, r.houve_paralisadas_no_ano, r.extintas_no_ano, r.houve_extintas_no_ano,
          r.total_matriculas, r.total_docentes, r.razao_aluno_docente ?? '',
        ])
      );
    });

    // Visão 3 — Matrículas, Docentes & Razão
    document.getElementById('sel-pessoas-scope')?.addEventListener('change', (ev) => {
      state.pessoasScope = ev.target.value;
      renderPessoasView();
    });
    document.getElementById('sel-pessoas-year')?.addEventListener('change', (ev) => {
      state.pessoasYear = Number(ev.target.value);
      renderPessoasView();
    });

    // Visão 4 — Catálogo Histórico de Escolas
    document.getElementById('cat-search')?.addEventListener('input', (ev) => {
      state.catSearch = ev.target.value;
      filterCatalog();
    });
    document.getElementById('cat-ano')?.addEventListener('change', (ev) => {
      state.catAno = ev.target.value;
      filterCatalog();
    });
    document.getElementById('cat-mun')?.addEventListener('change', (ev) => {
      state.catMun = ev.target.value;
      filterCatalog();
    });
    document.getElementById('cat-sit')?.addEventListener('change', (ev) => {
      state.catSit = ev.target.value;
      filterCatalog();
    });
    document.getElementById('cat-dep')?.addEventListener('change', (ev) => {
      state.catDep = ev.target.value;
      filterCatalog();
    });
    document.getElementById('cat-loc')?.addEventListener('change', (ev) => {
      state.catLoc = ev.target.value;
      filterCatalog();
    });
    document.getElementById('btn-cat-reset')?.addEventListener('click', () => {
      state.catSearch = '';
      state.catAno = 'ALL';
      state.catMun = 'ALL';
      state.catSit = 'ALL';
      state.catDep = 'ALL';
      state.catLoc = 'ALL';
      const ids = ['cat-search', 'cat-ano', 'cat-mun', 'cat-sit', 'cat-dep', 'cat-loc'];
      ids.forEach((id) => {
        const node = document.getElementById(id);
        if (node) node.value = id === 'cat-search' ? '' : 'ALL';
      });
      filterCatalog();
    });
    document.getElementById('cat-prev')?.addEventListener('click', () => {
      if (state.catPage > 1) {
        state.catPage -= 1;
        renderCatalogTable();
      }
    });
    document.getElementById('cat-next')?.addEventListener('click', () => {
      state.catPage += 1;
      renderCatalogTable();
    });
    document.getElementById('btn-export-cat-csv')?.addEventListener('click', () => {
      downloadCsv(
        'atlas_cariri_catalogo_filtrado.csv',
        ['Ano', 'Cod_INEP', 'Unidade_Escolar', 'Cod_Municipio', 'Municipio', 'Dependencia', 'Localizacao', 'Situacao', 'Matriculas', 'Docentes', 'Funcionarios'],
        state.catFiltered.map((r) => [
          r[0], r[3], r[4], r[1], r[2],
          DEP_LABELS[r[5]] || r[5],
          LOC_LABELS[r[6]] || r[6],
          SIT_LABELS[r[7]] || r[7],
          r[9], r[10], r[8],
        ])
      );
    });
  }

  function restorePreferences() {
    let savedTheme = null;
    let savedMotion = null;
    try {
      savedTheme = localStorage.getItem('atlas-cariri-theme');
      savedMotion = localStorage.getItem('atlas-cariri-reduced-motion');
    } catch (_) {
      // Ignorar se bloqueado
    }
    if (savedTheme === 'dark' || savedTheme === 'light') {
      document.documentElement.dataset.theme = savedTheme;
      const dark = savedTheme === 'dark';
      const btn = document.getElementById('btn-theme');
      const icon = document.getElementById('btn-theme-icon');
      const lbl = document.getElementById('btn-theme-label');
      if (btn) btn.setAttribute('aria-pressed', String(dark));
      if (icon) icon.textContent = dark ? '☀' : '☾';
      if (lbl) lbl.textContent = dark ? 'Claro' : 'Escuro';
    }
    const osReduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reduced = savedMotion === 'true' || (savedMotion === null && osReduced);
    document.documentElement.dataset.reducedMotion = reduced ? 'true' : 'false';
    const btnM = document.getElementById('btn-motion');
    const lblM = document.getElementById('btn-motion-label');
    if (btnM) btnM.setAttribute('aria-pressed', String(reduced));
    if (lblM) lblM.textContent = reduced ? 'Animações reduzidas' : 'Reduzir animações';
  }

  async function init() {
    restorePreferences();
    bindEvents();

    try {
      const [payload, geojson] = await Promise.all([
        loadJsonResource('atlas-payload-data', 'data/cariri_fluxo_dados.json'),
        loadJsonResource('atlas-geojson-data', 'data/cariri_municipios_wgs84.geojson'),
      ]);

      indexData(payload);
      populateSelects();

      mapView = globalThis.AtlasCaririMap.createMapView({
        container: document.getElementById('svg-map-stage'),
        legendContainer: document.getElementById('map-legend'),
        tooltipEl: document.getElementById('map-tooltip'),
        geojson,
        onSelect: (code) => selectMunicipality(code),
        onHover: (code) => {
          state.hoveredMun = code;
          syncRankingHover(code);
        },
      });

      filterCatalog();
      renderWorkspace();
    } catch (err) {
      const stage = document.getElementById('svg-map-stage');
      if (stage) {
        clearEl(stage);
        const msg = el('div', 'editorial-note', `Não foi possível carregar os dados do Atlas: ${esc(err && err.message ? err.message : 'erro inesperado')}`);
        msg.style.margin = '24px';
        stage.appendChild(msg);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
