# Áudio do Bubble Cash

## Tutorial (narração)

Arquivos atuais em `tutorial/` foram gerados por pipeline local (`scripts/generate-tutorial-audio.sh`) com voz **Microsoft Francisca (pt-BR)** via Edge TTS + exportação **OGG/Opus** para compatibilidade com Safari iOS, e **MP3** como fallback.

Para substituir por locução profissional de estúdio, grave no mesmo padrão de nome:

- `welcome.ogg` / `welcome.mp3`
- `aim.ogg` / `aim.mp3`
- `progress.ogg` / `progress.mp3`
- `bomb.ogg` / `bomb.mp3`
- `stone.ogg` / `stone.mp3`
- `done.ogg` / `done.mp3`

Textos alinhados em `lib/tutorial/script.ts` (`TUTORIAL_VOICES`).

Se os arquivos não existirem, o app usa fallback de **TTS do navegador**.