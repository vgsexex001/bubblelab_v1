#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
OUT="public/assets/audio/tutorial"
mkdir -p "$OUT"

declare -A LINES=(
  [welcome]="Treino gratuito para aprender a mirar, combinar cores, bombas e pedras. O saldo real não se move."
  [aim]="Toque na tela, arraste para mirar e solte para atirar."
  [progress]="Três ou mais bolhas da mesma cor estouram. Essa barra é a sua meta."
  [bomb]="Essa é a bomba. Atire nela para explodir as bolhas ao redor."
  [stone]="Essa é a pedra. Ela não estoura com o tiro. Ela só cai se ficar solta."
  [done]="Instruções concluídas. Estes pontos são simulados e não mexem no seu saldo."
)

for key in welcome aim progress bomb stone done; do
  mp3="$OUT/${key}.mp3"
  ogg="$OUT/${key}.ogg"
  edge-tts --voice pt-BR-ThalitaMultilingualNeural --write-media "$mp3" --text "${LINES[$key]}"
  ffmpeg -y -i "$mp3" -c:a libopus -b:a 72k "$ogg" -loglevel error
done

echo "Tutorial audio written to $OUT"