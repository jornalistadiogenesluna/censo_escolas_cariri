/* ==========================================================================
   Atlas da Educação Rural do Cariri — Motor Cartográfico Vetorial SVG Nativo
   Zero CDN externa | Projeção WGS84 com correção cos(-7.2°) | Escala multi-hue
   ========================================================================== */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COS_LAT = Math.cos((-7.2 * Math.PI) / 180);

  const PALETTES = Object.freeze({
    light: Object.freeze({
      multiHue: Object.freeze(['#228a8d', '#4c7a2c', '#c99b18', '#dc6a18', '#c42f2b']),
      zeroFill: '#dce4d6',
      nullFill: '#e6ebdc',
      gridStroke: 'rgba(65, 82, 71, 0.14)',
      compassText: '#415247',
    }),
    dark: Object.freeze({
      multiHue: Object.freeze(['#38b5b2', '#82bd42', '#e5bd3b', '#f28735', '#f26450']),
      zeroFill: '#25372f',
      nullFill: '#1f2e28',
      gridStroke: 'rgba(184, 199, 173, 0.14)',
      compassText: '#b8c7ad',
    }),
  });

  function isDarkTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) {
          node.setAttribute(k, String(v));
        }
      }
    }
    return node;
  }

  function clearEl(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function formatNumber(val, decimals) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    const d = decimals || 0;
    return Number(val).toLocaleString('pt-BR', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function projectLonLat(lon, lat) {
    return [lon * COS_LAT, -lat];
  }

  function ringCentroid(ring) {
    let area2 = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0, len = ring.length - 1; i < len; i += 1) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[i + 1];
      const cross = x0 * y1 - x1 * y0;
      area2 += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }
    if (Math.abs(area2) < 1e-9) {
      let sx = 0;
      let sy = 0;
      const n = Math.max(1, ring.length);
      for (const pt of ring) {
        sx += pt[0];
        sy += pt[1];
      }
      return { x: sx / n, y: sy / n, area: 0 };
    }
    return {
      x: cx / (3 * area2),
      y: cy / (3 * area2),
      area: Math.abs(area2) * 0.5,
    };
  }

  function buildQuantileClassifier(values, decimals, hasZeroClass) {
    const pal = isDarkTheme() ? PALETTES.dark : PALETTES.light;
    const colors = pal.multiHue;

    const clean = values
      .filter((v) => v !== null && v !== undefined && !Number.isNaN(v))
      .map(Number);

    const positives = hasZeroClass ? clean.filter((v) => v > 0) : clean.slice();
    positives.sort((a, b) => a - b);

    if (positives.length === 0) {
      return {
        colorFor(v) {
          if (v === null || v === undefined || Number.isNaN(v)) return pal.nullFill;
          return pal.zeroFill;
        },
        legend: [{ color: pal.zeroFill, label: '0 (sem registros)' }],
      };
    }

    const uniqueSorted = [...new Set(positives)];
    const numClasses = Math.min(colors.length, uniqueSorted.length);

    if (numClasses === 1) {
      const singleVal = uniqueSorted[0];
      const activeColor = colors[2];
      const legend = [];
      if (hasZeroClass && clean.some((v) => v === 0)) {
        legend.push({ color: pal.zeroFill, label: '0' });
      }
      legend.push({ color: activeColor, label: formatNumber(singleVal, decimals) });
      return {
        colorFor(v) {
          if (v === null || v === undefined || Number.isNaN(v)) return pal.nullFill;
          if (hasZeroClass && v === 0) return pal.zeroFill;
          return activeColor;
        },
        legend,
      };
    }

    const breaks = [];
    for (let i = 1; i < numClasses; i += 1) {
      const idx = Math.floor((i * positives.length) / numClasses);
      breaks.push(positives[Math.min(positives.length - 1, idx)]);
    }

    const thresholds = [];
    for (const b of breaks) {
      if (thresholds.length === 0 || b > thresholds[thresholds.length - 1]) {
        thresholds.push(b);
      }
    }

    const classCount = Math.min(colors.length, thresholds.length + 1);
    const chosenColors = [];
    for (let i = 0; i < classCount; i += 1) {
      const colorIdx = classCount === 1
        ? 2
        : Math.round((i * (colors.length - 1)) / (classCount - 1));
      chosenColors.push(colors[colorIdx]);
    }

    const minV = positives[0];
    const maxV = positives[positives.length - 1];
    const legend = [];

    if (hasZeroClass && clean.some((v) => v === 0)) {
      legend.push({ color: pal.zeroFill, label: '0' });
    }

    for (let i = 0; i < classCount; i += 1) {
      const low = i === 0 ? minV : thresholds[i - 1];
      const high = i === classCount - 1 ? maxV : thresholds[i];
      const lowText = formatNumber(low, decimals);
      const highText = formatNumber(high, decimals);
      const label = low === high ? lowText : (i === 0 ? `${lowText}–${highText}` : `>${lowText}–${highText}`);
      legend.push({ color: chosenColors[i], label });
    }

    return {
      colorFor(v) {
        if (v === null || v === undefined || Number.isNaN(v)) return pal.nullFill;
        if (hasZeroClass && v === 0) return pal.zeroFill;
        for (let i = 0; i < thresholds.length; i += 1) {
          if (v <= thresholds[i]) {
            return chosenColors[Math.min(i, chosenColors.length - 1)];
          }
        }
        return chosenColors[chosenColors.length - 1];
      },
      legend,
    };
  }

  function createMapView(options) {
    const container = options.container;
    const legendContainer = options.legendContainer;
    const tooltipEl = options.tooltipEl;
    const geojson = options.geojson;
    const onSelect = typeof options.onSelect === 'function' ? options.onSelect : () => {};
    const onHover = typeof options.onHover === 'function' ? options.onHover : () => {};

    const BASE_W = 800;
    const BASE_H = 560;
    const PAD = 34;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const rawFeatures = (geojson && Array.isArray(geojson.features) ? geojson.features : []).map((feat) => {
      const code = Number(feat.properties && (feat.properties.CD_MUN || feat.properties.co_municipio));
      const name = String((feat.properties && (feat.properties.NM_MUN || feat.properties.no_municipio)) || code);
      const geom = feat.geometry || {};
      const polygons = geom.type === 'Polygon'
        ? [geom.coordinates]
        : (geom.type === 'MultiPolygon' ? geom.coordinates : []);

      const projectedPolys = polygons.map((poly) =>
        poly.map((ring) =>
          ring.map(([lon, lat]) => {
            const pt = projectLonLat(lon, lat);
            if (pt[0] < minX) minX = pt[0];
            if (pt[0] > maxX) maxX = pt[0];
            if (pt[1] < minY) minY = pt[1];
            if (pt[1] > maxY) maxY = pt[1];
            return pt;
          })
        )
      );

      return { code, name, projectedPolys };
    });

    const spanX = Math.max(1e-6, maxX - minX);
    const spanY = Math.max(1e-6, maxY - minY);
    const scale = Math.min((BASE_W - PAD * 2) / spanX, (BASE_H - PAD * 2) / spanY);
    const offsetX = (BASE_W - spanX * scale) * 0.5;
    const offsetY = (BASE_H - spanY * scale) * 0.5;

    function toSvgPoint(pt) {
      return [
        offsetX + (pt[0] - minX) * scale,
        offsetY + (pt[1] - minY) * scale,
      ];
    }

    const features = rawFeatures.map((f) => {
      const pathParts = [];
      let bestCentroid = { x: BASE_W * 0.5, y: BASE_H * 0.5, area: -1 };

      for (const poly of f.projectedPolys) {
        poly.forEach((ring, ringIdx) => {
          const svgRing = ring.map(toSvgPoint);
          if (svgRing.length === 0) return;
          let seg = `M${svgRing[0][0].toFixed(1)},${svgRing[0][1].toFixed(1)}`;
          for (let i = 1; i < svgRing.length; i += 1) {
            seg += `L${svgRing[i][0].toFixed(1)},${svgRing[i][1].toFixed(1)}`;
          }
          seg += 'Z';
          pathParts.push(seg);

          if (ringIdx === 0) {
            const c = ringCentroid(svgRing);
            if (c.area > bestCentroid.area) {
              bestCentroid = c;
            }
          }
        });
      }

      return {
        code: f.code,
        name: f.name,
        d: pathParts.join(' '),
        cx: bestCentroid.x,
        cy: bestCentroid.y,
      };
    });

    clearEl(container);
    const svg = svgEl('svg', {
      viewBox: `0 0 ${BASE_W} ${BASE_H}`,
      role: 'img',
      'aria-label': 'Mapa vetorial coroplético dos 29 municípios da Região do Cariri',
      preserveAspectRatio: 'xMidYMid meet',
    });

    const gridLayer = svgEl('g', { class: 'map-grid-layer', 'aria-hidden': 'true' });
    const polyLayer = svgEl('g', { class: 'map-poly-layer' });
    const labelLayer = svgEl('g', { class: 'map-label-layer', 'aria-hidden': 'true' });
    const viewport = svgEl('g', { class: 'map-viewport' });

    for (let x = 80; x < BASE_W; x += 120) {
      gridLayer.appendChild(svgEl('line', {
        x1: x, y1: 16, x2: x, y2: BASE_H - 16,
        stroke: 'currentColor', 'stroke-opacity': '0.07', 'stroke-dasharray': '3 5',
      }));
    }
    for (let y = 70; y < BASE_H; y += 110) {
      gridLayer.appendChild(svgEl('line', {
        x1: 16, y1: y, x2: BASE_W - 16, y2: y,
        stroke: 'currentColor', 'stroke-opacity': '0.07', 'stroke-dasharray': '3 5',
      }));
    }

    const compass = svgEl('g', { transform: `translate(${BASE_W - 44}, 82)`, 'aria-hidden': 'true' });
    compass.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: 16,
      fill: 'none', stroke: 'currentColor', 'stroke-opacity': '0.28', 'stroke-width': '1',
    }));
    compass.appendChild(svgEl('polygon', {
      points: '0,-12 4,2 0,-1 -4,2',
      fill: 'var(--olive)',
    }));
    const northText = svgEl('text', {
      x: 0, y: 12, 'text-anchor': 'middle',
      'font-family': 'var(--font-mono)', 'font-size': '8.5', 'font-weight': '700',
      fill: 'currentColor', 'fill-opacity': '0.72',
    });
    northText.textContent = 'N';
    compass.appendChild(northText);

    viewport.appendChild(polyLayer);
    viewport.appendChild(labelLayer);
    svg.appendChild(gridLayer);
    svg.appendChild(viewport);
    svg.appendChild(compass);
    container.appendChild(svg);

    const pathByCode = new Map();
    const labelByCode = new Map();
    let currentDataByCode = new Map();
    let currentMetric = null;
    let currentYear = 2025;
    let selectedCode = null;
    let hoveredCode = null;
    let showLabels = true;

    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStart = null;
    let draggedMoved = false;

    function applyTransform() {
      const cx = BASE_W * 0.5;
      const cy = BASE_H * 0.5;
      const maxPanX = (BASE_W * (zoom - 1)) * 0.55;
      const maxPanY = (BASE_H * (zoom - 1)) * 0.55;
      panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
      panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
      const tx = cx - cx * zoom + panX;
      const ty = cy - cy * zoom + panY;
      viewport.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${zoom.toFixed(3)})`);
      const labelFont = Math.max(6.2, 9.4 / Math.sqrt(zoom));
      for (const lbl of labelByCode.values()) {
        lbl.setAttribute('font-size', labelFont.toFixed(1));
      }
    }

    function showTooltip(code, clientX, clientY) {
      if (!tooltipEl) return;
      const row = currentDataByCode.get(code);
      const feat = features.find((f) => f.code === code);
      if (!feat || !row || !currentMetric) {
        tooltipEl.hidden = true;
        return;
      }

      clearEl(tooltipEl);
      const title = document.createElement('div');
      title.className = 'tt-title';
      title.textContent = `${feat.name} (${currentYear})`;
      tooltipEl.appendChild(title);

      const items = [
        [currentMetric.shortLabel, formatNumber(row[currentMetric.key], currentMetric.decimals)],
        ['Escolas na base', formatNumber(row.qtd_escolas_na_base, 0)],
        ['Ativas', formatNumber(row.ativas_no_ano, 0)],
        ['Paralisadas / Extintas', `${formatNumber(row.paralisadas_no_ano, 0)} / ${formatNumber(row.extintas_no_ano, 0)}`],
        ['Matrículas', formatNumber(row.total_matriculas, 0)],
        ['Docentes', formatNumber(row.total_docentes, 0)],
        ['Razão al./doc.', formatNumber(row.razao_aluno_docente, 2)],
      ];

      for (const [k, v] of items) {
        const line = document.createElement('div');
        line.className = 'tt-row';
        const sKey = document.createElement('span');
        sKey.textContent = k;
        const sVal = document.createElement('span');
        sVal.className = 'tt-val';
        sVal.textContent = v;
        line.appendChild(sKey);
        line.appendChild(sVal);
        tooltipEl.appendChild(line);
      }

      tooltipEl.hidden = false;
      const hostRect = container.getBoundingClientRect();
      const ttRect = tooltipEl.getBoundingClientRect();
      let left = clientX - hostRect.left + 14;
      let top = clientY - hostRect.top - 12;
      if (left + ttRect.width > hostRect.width - 10) {
        left = Math.max(10, clientX - hostRect.left - ttRect.width - 14);
      }
      if (top + ttRect.height > hostRect.height - 10) {
        top = Math.max(10, hostRect.height - ttRect.height - 10);
      }
      if (top < 54) top = 54;
      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    }

    function hideTooltip() {
      if (tooltipEl) tooltipEl.hidden = true;
    }

    function syncHighlightClasses() {
      for (const [code, pathNode] of pathByCode.entries()) {
        const isSel = selectedCode !== null && code === selectedCode;
        const isHov = hoveredCode !== null && code === hoveredCode;
        const isDim = selectedCode !== null && !isSel && !isHov;
        pathNode.classList.toggle('is-selected', isSel);
        pathNode.classList.toggle('is-hovered', isHov);
        pathNode.classList.toggle('is-dimmed', isDim);
        if (isSel || isHov) {
          polyLayer.appendChild(pathNode);
        }
      }
    }

    for (const feat of features) {
      const pathNode = svgEl('path', {
        d: feat.d,
        'fill-rule': 'evenodd',
        class: 'mun-poly',
        tabindex: '0',
        role: 'button',
        'data-code': feat.code,
        'aria-label': feat.name,
      });

      pathNode.addEventListener('pointerenter', (ev) => {
        hoveredCode = feat.code;
        syncHighlightClasses();
        showTooltip(feat.code, ev.clientX, ev.clientY);
        onHover(feat.code);
      });

      pathNode.addEventListener('pointermove', (ev) => {
        if (!isDragging) {
          showTooltip(feat.code, ev.clientX, ev.clientY);
        }
      });

      pathNode.addEventListener('pointerleave', () => {
        if (hoveredCode === feat.code) {
          hoveredCode = null;
          syncHighlightClasses();
          hideTooltip();
          onHover(null);
        }
      });

      pathNode.addEventListener('focus', () => {
        hoveredCode = feat.code;
        syncHighlightClasses();
        const r = pathNode.getBoundingClientRect();
        showTooltip(feat.code, r.left + r.width * 0.5, r.top + r.height * 0.5);
        onHover(feat.code);
      });

      pathNode.addEventListener('blur', () => {
        if (hoveredCode === feat.code) {
          hoveredCode = null;
          syncHighlightClasses();
          hideTooltip();
          onHover(null);
        }
      });

      pathNode.addEventListener('click', () => {
        if (draggedMoved) return;
        onSelect(feat.code === selectedCode ? null : feat.code);
      });

      pathNode.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelect(feat.code === selectedCode ? null : feat.code);
        }
      });

      polyLayer.appendChild(pathNode);
      pathByCode.set(feat.code, pathNode);

      const lbl = svgEl('text', {
        x: feat.cx.toFixed(1),
        y: feat.cy.toFixed(1),
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        class: 'mun-label',
      });
      lbl.textContent = feat.name;
      labelLayer.appendChild(lbl);
      labelByCode.set(feat.code, lbl);
    }

    // Pan & Wheel Zoom
    container.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || zoom <= 1.01) return;
      isDragging = true;
      draggedMoved = false;
      dragStart = { x: ev.clientX, y: ev.clientY, panX, panY };
      container.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (ev) => {
      if (!isDragging || !dragStart) return;
      const dx = ev.clientX - dragStart.x;
      const dy = ev.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 4) draggedMoved = true;
      const rect = container.getBoundingClientRect();
      const ratioX = BASE_W / Math.max(1, rect.width);
      const ratioY = BASE_H / Math.max(1, rect.height);
      panX = dragStart.panX + dx * ratioX;
      panY = dragStart.panY + dy * ratioY;
      applyTransform();
    });

    window.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      dragStart = null;
      container.classList.remove('is-dragging');
      setTimeout(() => { draggedMoved = false; }, 0);
    });

    container.addEventListener('wheel', (ev) => {
      if (!ev.ctrlKey && zoom <= 1 && ev.deltaY > 0) return;
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.18 : 0.85;
      zoom = Math.max(1, Math.min(4.5, zoom * factor));
      if (zoom <= 1.02) {
        zoom = 1;
        panX = 0;
        panY = 0;
      }
      applyTransform();
    }, { passive: false });

    function renderLegend(legendItems, metricMeta) {
      if (!legendContainer) return;
      clearEl(legendContainer);

      const title = document.createElement('div');
      title.className = 'legend-title';
      title.textContent = `${metricMeta.shortLabel} · Escala policromática`;
      legendContainer.appendChild(title);

      const wrap = document.createElement('div');
      wrap.className = 'legend-classes';
      for (const item of legendItems) {
        const chip = document.createElement('span');
        chip.className = 'legend-chip';
        const sw = document.createElement('i');
        sw.className = 'legend-box';
        sw.style.backgroundColor = item.color;
        const txt = document.createElement('span');
        txt.textContent = item.label;
        chip.appendChild(sw);
        chip.appendChild(txt);
        wrap.appendChild(chip);
      }
      legendContainer.appendChild(wrap);
    }

    function update(yearRows, metricMeta, year, pinnedCode) {
      currentMetric = metricMeta;
      currentYear = year;
      selectedCode = pinnedCode;
      currentDataByCode = new Map();

      const values = [];
      for (const r of yearRows) {
        currentDataByCode.set(Number(r.co_municipio), r);
        values.push(r[metricMeta.key]);
      }

      const hasZeroClass = metricMeta.zeroSeparated === true;
      const classifier = buildQuantileClassifier(values, metricMeta.decimals, hasZeroClass);

      for (const feat of features) {
        const row = currentDataByCode.get(feat.code);
        const val = row ? row[metricMeta.key] : null;
        const pathNode = pathByCode.get(feat.code);
        if (!pathNode) continue;
        pathNode.setAttribute('fill', classifier.colorFor(val));
        const valStr = formatNumber(val, metricMeta.decimals);
        pathNode.setAttribute('aria-label', `${feat.name}: ${metricMeta.label} em ${year} = ${valStr}`);
        pathNode.setAttribute('aria-pressed', String(selectedCode === feat.code));
      }

      renderLegend(classifier.legend, metricMeta);
      syncHighlightClasses();
    }

    function setZoom(delta) {
      zoom = Math.max(1, Math.min(4.5, zoom * delta));
      if (zoom <= 1.02) {
        zoom = 1;
        panX = 0;
        panY = 0;
      }
      applyTransform();
    }

    function resetView() {
      zoom = 1;
      panX = 0;
      panY = 0;
      applyTransform();
    }

    function setLabelsVisible(visible) {
      showLabels = Boolean(visible);
      labelLayer.style.display = showLabels ? '' : 'none';
    }

    function setHovered(code) {
      hoveredCode = code;
      syncHighlightClasses();
    }

    function setSelected(code) {
      selectedCode = code;
      for (const [c, pathNode] of pathByCode.entries()) {
        pathNode.setAttribute('aria-pressed', String(selectedCode === c));
      }
      syncHighlightClasses();
    }

    applyTransform();

    return Object.freeze({
      update,
      zoomIn: () => setZoom(1.3),
      zoomOut: () => setZoom(0.77),
      resetView,
      setLabelsVisible,
      setHovered,
      setSelected,
    });
  }

  Object.defineProperty(globalThis, 'AtlasCaririMap', {
    value: Object.freeze({
      createMapView,
      buildQuantileClassifier,
    }),
    writable: false,
    configurable: false,
    enumerable: false,
  });
})();
