#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
OUT="public/assets/audio/tutorial"
mkdir -p "$OUT"

declare -A LINES=(
  [welcome]="Olá! Bem-vindo ao Bubble Cash. Neste treino você aprende sem usar saldo de verdade."
  [aim]="Segure na tela, arraste para mirar e solte para atirar a bolha."
  [progress]="Três ou mais bolhas iguais estouram e a barra de progresso sobe."
  [bomb]="Essa bolha é uma bomba. Acerte-a para explodir as vizinhas."
  [stone]="A pedra não estoura no tiro. Ela só cai quando fica sem apoio."
  [done]="Perfeito! Treino concluído. Agora você já pode jogar."
)

for key in welcome aim progress bomb stone done; do
  mp3="$OUT/${key}.mp3"
  ogg="$OUT/${key}.ogg"
  edge-tts --voice pt-BR-ThalitaMultilingualNeural --write-media "$mp3" --text "${LINES[$key]}"
  ffmpeg -y -i "$mp3" -c:a libopus -b:a 72k "$ogg" -loglevel error
done

echo "Tutorial audio written to $OUT"