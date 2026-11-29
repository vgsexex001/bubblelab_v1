# Relatórios Pixelmatch

Gerado por `tests/visual/compare-references.spec.ts`.

Cada caso produz:

- `*-current.png` — captura normalizada (390×844)
- `*-ref.png` — referência do anexo redimensionada
- `*-diff.png` — mapa de diferenças
- `*-report.json` — `mismatchRatio` (0–1)

Limiar de regressão no teste: **68%** de pixels divergentes (referências são screenshots de browser com chrome; o app usa viewport limpo). Ajuste fino visual deve reduzir gradualmente esse índice.