/* ==========================================================================
   Data Science Charts Module — Chart.js 4
   Padrão Cromático Estatístico: Destaque Verde Oliva | Números Quentes |
   Cores Distintas por Grandeza | Zero Roxo, Zero Marrom, Zero Branco no Escuro
   ========================================================================== */

window.AtlasCharts = (() => {
  const instances = {};

  function destroy(key) {
    if (instances[key]) {
      instances[key].destroy();
      delete instances[key];
    }
  }

  function themeColors() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      dark,
      text: dark ? "#e8dfb8" : "#415247",
      numText: dark ? "#f59a3d" : "#c95412",
      grid: dark ? "rgba(232,223,184,0.1)" : "rgba(98,115,86,0.16)",
      surfaceBorder: dark ? "#1f2e28" : "#fbfcf6",
      olive: dark ? "#9ec447" : "#566e22",
      matriculas: dark ? "#f2b838" : "#d97f14",
      teal: dark ? "#3ec4c0" : "#187a7c",
      paralisadas: dark ? "#f2c44d" : "#d99814",
      extintas: dark ? "#f26450" : "#c42f2b",
      extintasAnt: dark ? "#f58a38" : "#d95f18",
      neutral: dark ? "#94ab8c" : "#627356",
    };
  }

  function colorForIndicator(indicatorId, c) {
    switch (indicatorId) {
      case "ativas":
      case "densidade_ativas_100km2":
        return c.olive;
      case "total_matriculas":
        return c.matriculas;
      case "total_docentes":
        return c.teal;
      case "razao_aluno_docente":
        return c.extintasAnt;
      case "inativas":
        return c.extintas;
      default:
        return c.olive;
    }
  }

  // 1. Sidebar 10-year evolution (selected municipality OR Cariri aggregate)
  function renderSidebarChart(canvasId, series, titleLabel) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const c = themeColors();
    const anos = series.map((d) => d.ano);
    const ativas = series.map((d) => d.ativas);
    const matriculas = series.map((d) => d.matriculas);

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: anos,
        datasets: [
          {
            type: "bar",
            label: "Escolas Ativas",
            data: ativas,
            backgroundColor: c.olive + "d9",
            borderRadius: 4,
            yAxisID: "y",
            order: 2,
          },
          {
            type: "line",
            label: "Matrículas",
            data: matriculas,
            borderColor: c.matriculas,
            backgroundColor: c.matriculas,
            borderWidth: 2.3,
            pointRadius: 3,
            tension: 0.25,
            yAxisID: "y1",
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: c.text, boxWidth: 10, font: { size: 11 } },
          },
          title: { display: false, text: titleLabel },
        },
        scales: {
          x: {
            ticks: { color: c.text, font: { size: 10 } },
            grid: { display: false },
          },
          y: {
            position: "left",
            beginAtZero: true,
            ticks: { color: c.olive, font: { size: 10, weight: "600" } },
            grid: { color: c.grid },
          },
          y1: {
            position: "right",
            beginAtZero: true,
            ticks: {
              color: c.matriculas,
              font: { size: 10, weight: "600" },
              callback: (v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v),
            },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });
  }

  // 2. Full Regional Series (Ativas / Paralisadas / Extintas + Matrículas)
  function renderRegionalSeriesChart(canvasId, serieCariri) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const c = themeColors();
    const anos = serieCariri.map((d) => d.ano);

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: anos,
        datasets: [
          {
            label: "Ativas",
            data: serieCariri.map((d) => d.ativas),
            backgroundColor: c.olive + "dd",
            stack: "esc",
            borderRadius: 3,
            yAxisID: "y",
          },
          {
            label: "Paralisadas",
            data: serieCariri.map((d) => d.paralisadas),
            backgroundColor: c.paralisadas + "dd",
            stack: "esc",
            borderRadius: 3,
            yAxisID: "y",
          },
          {
            label: "Extintas",
            data: serieCariri.map((d) => d.extintas),
            backgroundColor: c.extintas + "dd",
            stack: "esc",
            borderRadius: 3,
            yAxisID: "y",
          },
          {
            type: "line",
            label: "Matrículas Rurais",
            data: serieCariri.map((d) => d.matriculas),
            borderColor: c.matriculas,
            backgroundColor: c.matriculas,
            borderWidth: 2.6,
            pointRadius: 4,
            tension: 0.25,
            yAxisID: "y1",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { color: c.text, font: { size: 11 } } },
        },
        scales: {
          x: { stacked: true, ticks: { color: c.text }, grid: { display: false } },
          y: {
            stacked: true,
            title: { display: true, text: "Escolas (Censo)", color: c.text, font: { size: 11 } },
            ticks: { color: c.numText },
            grid: { color: c.grid },
          },
          y1: {
            position: "right",
            title: { display: true, text: "Matrículas", color: c.matriculas, font: { size: 11 } },
            ticks: {
              color: c.matriculas,
              callback: (v) => `${(v / 1000).toFixed(0)}k`,
            },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });
  }

  // 3. Inactivity Time Series (TP_SITUACAO_FUNCIONAMENTO: 2=Paralisada, 3=Extinta no ano, 4=Extinta anos anteriores)
  function renderInactivitySeriesChart(canvasId, serieCariri) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const c = themeColors();
    const anos = serieCariri.map((d) => d.ano);

    const paralisadas = serieCariri.map((d) => d.paralisadas || 0);
    const extintas = serieCariri.map((d) => d.extintas || 0);
    const extintasAnt = serieCariri.map((d) => d.extintas_anteriores || 0);
    const totalInativas = serieCariri.map((d) => (d.paralisadas || 0) + (d.extintas || 0) + (d.extintas_anteriores || 0));

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: anos,
        datasets: [
          {
            label: "Paralisadas (Cód. 2)",
            data: paralisadas,
            backgroundColor: c.paralisadas + "dd",
            stack: "inat",
            borderRadius: 3,
            order: 2,
          },
          {
            label: "Extintas no Ano (Cód. 3)",
            data: extintas,
            backgroundColor: c.extintas + "dd",
            stack: "inat",
            borderRadius: 3,
            order: 2,
          },
          {
            label: "Extintas Anos Ant. (Cód. 4)",
            data: extintasAnt,
            backgroundColor: c.extintasAnt + "dd",
            stack: "inat",
            borderRadius: 3,
            order: 2,
          },
          {
            type: "line",
            label: "Total Inativas (2 + 3 + 4)",
            data: totalInativas,
            borderColor: c.teal,
            backgroundColor: c.teal,
            borderWidth: 2.6,
            pointRadius: 4,
            tension: 0.25,
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { color: c.text, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString("pt-BR")} escolas`,
            },
          },
        },
        scales: {
          x: { stacked: true, ticks: { color: c.text }, grid: { display: false } },
          y: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: "Escolas Rurais Inativas", color: c.text, font: { size: 11 } },
            ticks: { color: c.numText },
            grid: { color: c.grid },
          },
        },
      },
    });
  }

  // 4. Administrative Dependency Breakdown Donut
  function renderDependencyChart(canvasId, yearSummary) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || !yearSummary) return;
    const c = themeColors();

    instances[canvasId] = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Municipal", "Privada", "Estadual", "Federal"],
        datasets: [
          {
            data: [
              yearSummary.municipais,
              yearSummary.privadas,
              yearSummary.estaduais,
              yearSummary.federais,
            ],
            backgroundColor: [c.olive, c.matriculas, c.extintasAnt, c.teal],
            borderWidth: 2,
            borderColor: c.surfaceBorder,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "60%",
        plugins: {
          legend: { position: "right", labels: { color: c.text, font: { size: 12 } } },
        },
      },
    });
  }

  // 5. Horizontal Ranking Chart for the 29 Municipalities
  function renderRankingChart(canvasId, rows, indicatorMeta) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const c = themeColors();

    const sorted = [...rows].sort((a, b) => (b.val ?? -Infinity) - (a.val ?? -Infinity));
    const labels = sorted.map((r) => r.nome);
    const values = sorted.map((r) => r.val ?? 0);
    const baseColor = colorForIndicator(indicatorMeta.id, c);
    const colors = sorted.map((r) => {
      if (indicatorMeta.diverging) {
        return r.val > 0 ? c.olive : r.val < 0 ? c.extintas : c.neutral;
      }
      return baseColor + "dd";
    });

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: indicatorMeta.label,
            data: values,
            backgroundColor: colors,
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${indicatorMeta.label}: ${indicatorMeta.format(ctx.parsed.x)}`,
            },
          },
        },
        scales: {
          x: { ticks: { color: c.numText, font: { size: 11, weight: "600" } }, grid: { color: c.grid } },
          y: { ticks: { color: c.text, font: { size: 11 } }, grid: { display: false } },
        },
      },
    });
  }

  return Object.freeze({
    renderSidebarChart,
    renderRegionalSeriesChart,
    renderInactivitySeriesChart,
    renderDependencyChart,
    renderRankingChart,
  });
})();
