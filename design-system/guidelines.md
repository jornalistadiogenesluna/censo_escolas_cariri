# Design System Guidelines — Lousa Verde-Oliva & Lápis Policromáticos

> Gerado pelo agente especialista **`figma-design`** integrado à skill **`/mcp-figma`** (WCAG 2.2 AA/AAA · Read-Only · Zero PII).

## 1. Direção de Arte (Derivada da Imagem de Referência)
- **Superfície-Assinatura**: Lousa verde-oliva fosca (`#24352d` no cabeçalho claro e `#17221d` / `#1f2e28` no modo escuro) com microtextura sutil de giz.
- **Cor de Destaque Principal**: **Verde Oliva** (`#566e22` no claro / `#9ec447` no escuro), aplicada em estados ativos, realces de navegação, foco de teclado, bordas estruturais e indicadores de escolas ativas.
- **Ênfase Quente para Números & Percentuais**: Todos os KPIs numéricos, percentuais, valores de ranking e badges de destaque utilizam tons quentes de alta legibilidade (`#c95412`, `#b0720c`, `#bf2e26` no claro; `#f59a3d`, `#f2c44d`, `#f26450` no escuro).
- **Destaque Tipográfico Editorial**: Título serifado (`Playfair Display`) com *"Educação Rural"* em laranja-giz quente (`#eb8b38` / `#f29640`) sobre a lousa verde-oliva, reproduzindo fielmente o contraste editorial da imagem de referência.

## 2. Invariantes Cromáticos Estritos
1. **Proibido usar tons da mesma cor para variações estatísticas**: Todas as 5 classes coropléticas e todas as séries de gráficos utilizam escalas **policromáticas (multi-hue)** com transições perceptuais entre matizes distintos (ciano/água → verde-oliva → ouro → tangerina → carmesim).
2. **Cores Proibidas**:
   - **Zero Roxo** em todo o sistema (tokens, mapas, gráficos, badges).
   - **Zero Marrom** em todo o sistema (neutros sempre em ardósia-oliva mineral, nunca terroso/marrom).
   - **Zero Branco Puro (`#fff` / `#ffffff`) em imagens, SVGs ou textos no modo escuro**: textos e traços claros utilizam creme-giz quente (`#ebe2bc` / `#e8dfb8`).
3. **Consistência Semântica por Grandeza Estatística**:
   - **Escolas Ativas**: Verde Oliva (`#566e22` / `#9ec447`)
   - **Matrículas / Alunos**: Âmbar Dourado Quente (`#d97f14` / `#f2b838`)
   - **Docentes**: Azul-Petróleo Mineral (`#187a7c` / `#3ec4c0`)
   - **Razão Alunos/Docente**: Tangerina Quente (`#d45316` / `#f58634`)
   - **Paralisadas (Cód. 2)**: Ouro Calêndula (`#d99814` / `#f2c44d`)
   - **Extintas no Ano (Cód. 3)**: Carmesim Quente (`#c42f2b` / `#f26450`)
   - **Extintas Anos Ant. (Cód. 4)**: Laranja Queimado (`#d95f18` / `#f58a38`)
   - **Total Inativas (Linha)**: Turquesa Petróleo (`#1c7a7a` / `#47c9c4`)

## 3. Opções Arquiteturais Avaliadas (Fase 5 — `figma-design`)
| Opção | Arquétipo | Decisão |
| :--- | :--- | :--- |
| **Opção 1 — Essencial & Alta Clareza** | Editorial minimalista sobre papel claro com cabeçalho lousa | Base da legibilidade de dados e leitura rápida de KPIs quentes |
| **Opção 2 — Operacional & Modular** *(Selecionada)* | Workspace Cartográfico `100dvh` sem scroll + Lousa Verde-Oliva + Escalas Policromáticas Padronizadas | **Adotada**: preserva 100% do layout produtivo (mapa 20 km, ranking lateral, gaveta mobile, 4 abas) com identidade visual fiel à referência |
| **Opção 3 — Expressiva & Diferenciada** | Portal narrativo em modo lousa integral (dark-first) | Aplicada integralmente no tema `[data-theme="dark"]` com giz creme (`#e8dfb8`), destaque oliva (`#9ec447`) e zero branco puro |

## 4. Segurança DOM & Acessibilidade
- Contraste validado via `design-reference-extractor.mjs` ($\ge 4.5:1$ AA / $\ge 7:1$ AAA).
- Emblema SVG sanitizado via `dom-svg-sanitizer.mjs` (`safe: true`).
- Zero vazamentos auditado via `leak-scanner.mjs` (`clean: true`) e `security.test.mjs` (`13/13` pass).
