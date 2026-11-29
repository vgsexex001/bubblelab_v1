# Relatórios Pixelmatch (Fase 13)

Gerado por `tests/visual/compare-references.spec.ts` no modo **ROI** (`tests/visual/refs-cropped`).

Cada caso produz, por viewport (`375`, `390`, `402`, `430`):

- `*-current.png` — captura do elemento `data-visual`
- `*-ref.png` — referência recortada (sem chrome Safari)
- `*-diff.png` — mapa de diferenças
- `*-report.json` — `mismatchRatio` (0–1), modo `roi-cropped`

**Meta Fase 13:** `mismatchRatio < 0.05` (5%).  
**Última medição (390):** login ~52%, signup ~31%, play ~68%, deposit ~36% — ver `390/*-report.json`.

Ajustes finos exigem alinhar ROIs, fundos (`forest-auth.webp` vs arte do anexo) e tipografia do design system.