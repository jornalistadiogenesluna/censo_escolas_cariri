/* ==========================================================================
   Gemini Geospatial & Education Analyst Module (gemini-api-dev skill)
   Uses official @google/genai SDK (Interactions API) with gemini-4-hydrogen.
   Client-side optional BYOK (sessionStorage) — 100% compatible with GitHub
   Pages and Firebase Hosting Spark (free tier).
   ========================================================================== */

window.AtlasGemini = (() => {
  const STORAGE_KEY = "atlas_cariri_gemini_key";
  const MODEL_ID = "gemini-4-hydrogen";

  function getApiKey() {
    return sessionStorage.getItem(STORAGE_KEY) || "";
  }

  function setApiKey(key) {
    const clean = (key || "").trim();
    if (clean) {
      sessionStorage.setItem(STORAGE_KEY, clean);
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  // Deterministic Data Science Insights computed directly from Cariri views
  function computeOfflineInsights(data) {
    const s2016 = data.serie_cariri[0];
    const s2025 = data.serie_cariri[data.serie_cariri.length - 1];
    const diffAtivas = s2025.ativas - s2016.ativas;
    const pctAtivas = ((diffAtivas / s2016.ativas) * 100).toFixed(1).replace(".", ",");
    const diffMat = s2025.matriculas - s2016.matriculas;
    const pctMat = ((diffMat / s2016.matriculas) * 100).toFixed(1).replace(".", ",");

    const periodoList = Object.values(data.periodo);
    const maiorQueda = [...periodoList].sort((a, b) => a.saldo_ativas_2016_2025 - b.saldo_ativas_2016_2025)[0];
    const maiorAlta = [...periodoList].sort((a, b) => b.saldo_ativas_2016_2025 - a.saldo_ativas_2016_2025)[0];
    const zerados = periodoList.filter((m) => m.ativas_2025 === 0);

    const ce2016 = data.benchmarks.ceara[0];
    const ce2025 = data.benchmarks.ceara[data.benchmarks.ceara.length - 1];
    const cePctAtivas = (((ce2025.escolas_rurais_ativas - ce2016.escolas_rurais_ativas) / ce2016.escolas_rurais_ativas) * 100)
      .toFixed(1)
      .replace(".", ",");

    const br2016 = data.benchmarks.brasil[0];
    const br2025 = data.benchmarks.brasil[data.benchmarks.brasil.length - 1];
    const brPctAtivas = (((br2025.escolas_rurais_ativas - br2016.escolas_rurais_ativas) / br2016.escolas_rurais_ativas) * 100)
      .toFixed(1)
      .replace(".", ",");

    const avgMat2016 = (s2016.matriculas / s2016.ativas).toFixed(1).replace(".", ",");
    const avgMat2025 = (s2025.matriculas / s2025.ativas).toFixed(1).replace(".", ",");

    return [
      {
        title: "Retração da Rede Física Rural (2016–2025)",
        body: `O Cariri passou de ${s2016.ativas} para ${s2025.ativas} escolas rurais ativas (${diffAtivas} unidades; ${pctAtivas}%). No mesmo período, o Ceará variou ${cePctAtivas}% e o Brasil ${brPctAtivas}%, evidenciando nucleação escolar intensa.`,
      },
      {
        title: "Nucleação e Porte Médio das Escolas",
        body: `Enquanto a rede física encolheu ${pctAtivas}%, as matrículas rurais variaram ${pctMat}% (${s2016.matriculas.toLocaleString("pt-BR")} → ${s2025.matriculas.toLocaleString("pt-BR")}). O porte médio saltou de ${avgMat2016} para ${avgMat2025} alunos por escola ativa, com razão aluno/docente caindo de ${s2016.razao_aluno_docente} para ${s2025.razao_aluno_docente}.`,
      },
      {
        title: "Extremos Territoriais no Decênio",
        body: `Maior redução absoluta: ${maiorQueda.NO_MUNICIPIO} (${maiorQueda.ativas_2016} → ${maiorQueda.ativas_2025}, saldo ${maiorQueda.saldo_ativas_2016_2025}). Melhor saldo: ${maiorAlta.NO_MUNICIPIO} (${maiorAlta.ativas_2016} → ${maiorAlta.ativas_2025}, saldo ${maiorAlta.saldo_ativas_2016_2025 >= 0 ? "+" : ""}${maiorAlta.saldo_ativas_2016_2025}).`,
      },
      {
        title: "Alerta de Deserto Escolar Rural & Qualidade Censitária",
        body: `${zerados.length > 0 ? `${zerados.map((z) => z.NO_MUNICIPIO).join(", ")} chegou a 0 escolas rurais ativas em 2025.` : "Todos os municípios mantiveram ao menos 1 escola rural ativa em 2025."} Foram identificados 6 registros com alerta censitário ATIVA_SEM_EQUIPE_OU_ALUNOS no decênio.`,
      },
    ];
  }

  function buildContextSummary(data, state) {
    const s2016 = data.serie_cariri[0];
    const s2025 = data.serie_cariri[data.serie_cariri.length - 1];
    const sYear = data.serie_cariri.find((d) => d.ano === state.year) || s2025;
    const topQueda = Object.values(data.periodo)
      .sort((a, b) => a.saldo_ativas_2016_2025 - b.saldo_ativas_2016_2025)
      .slice(0, 5)
      .map((m) => `${m.NO_MUNICIPIO}: ${m.ativas_2016}->${m.ativas_2025} (${m.var_pct_ativas_2016_2025}%)`)
      .join("; ");

    let selCtx = "Nenhum município selecionado especificamente (visão regional dos 29 municípios).";
    if (state.selectedMun && data.periodo[state.selectedMun]) {
      const p = data.periodo[state.selectedMun];
      const a = data.anual[String(state.year)]?.[state.selectedMun];
      selCtx = `Município em foco: ${p.NO_MUNICIPIO} (IBGE ${p.CO_MUNICIPIO}, RGI ${p.NM_RGI}, Área ${p.AREA_KM2} km²). ` +
        `2016->2025: Ativas ${p.ativas_2016}->${p.ativas_2025} (saldo ${p.saldo_ativas_2016_2025}, ${p.var_pct_ativas_2016_2025}%), ` +
        `Matrículas ${p.matriculas_2016}->${p.matriculas_2025} (${p.var_pct_matriculas_2016_2025}%), ` +
        `Docentes ${p.docentes_2016}->${p.docentes_2025}. Em ${state.year}: ${a?.ativas} ativas, ${a?.paralisadas} paralisadas, ${a?.extintas} extintas, ${a?.total_matriculas} matrículas, ${a?.total_docentes} docentes.`;
    }

    return [
      `DATASET: Atlas da Educação Rural na Região do Cariri (CE) — Escolas Rurais (Censo Escolar INEP 2016–2025).`,
      `REGIÃO: 29 municípios (RGI Juazeiro do Norte e RGI Brejo Santo), 900 escolas rurais únicas catalogadas no período.`,
      `SÉRIE REGIONAL: 2016 (${s2016.ativas} ativas, ${s2016.matriculas} matrículas, ${s2016.docentes} docentes) -> 2025 (${s2025.ativas} ativas, ${s2025.matriculas} matrículas, ${s2025.docentes} docentes).`,
      `ANO SELECIONADO (${state.year}): ${sYear.ativas} ativas, ${sYear.paralisadas} paralisadas, ${sYear.extintas} extintas, ${sYear.matriculas} matrículas, ${sYear.docentes} docentes, razão ${sYear.razao_aluno_docente} alunos/docente.`,
      `MAIORES QUEDAS (2016-2025): ${topQueda}.`,
      selCtx,
    ].join("\n");
  }

  async function askGemini(question, data, state) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error("Informe uma chave da Gemini API para enviar perguntas personalizadas ao modelo gemini-4-hydrogen.");
    }

    const { GoogleGenAI } = await import("https://esm.sh/@google/genai@latest");
    const client = new GoogleGenAI({ apiKey });

    const context = buildContextSummary(data, state);
    const systemInstruction =
      "Você é um cientista de dados educacionais e analista de geoprocessamento especialista na Região do Cariri (Ceará, Brasil). " +
      "Responda em português do Brasil, de forma objetiva, técnica e fundamentada exclusivamente nos dados do Censo Escolar (2016–2025) fornecidos no contexto. " +
      "Destaque implicações territoriais, nucleação escolar, transporte rural e políticas públicas quando pertinente.";

    const interaction = await client.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Contexto dos dados:\n${context}\n\nPergunta do pesquisador:\n${question}`,
    });

    return interaction.output_text || "Sem resposta textual retornada pelo modelo.";
  }

  return {
    MODEL_ID,
    getApiKey,
    setApiKey,
    computeOfflineInsights,
    askGemini,
  };
})();
