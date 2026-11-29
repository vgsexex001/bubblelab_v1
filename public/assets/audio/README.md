# Áudio do Bubble Cash

## Tutorial (narração)

Arquivos atuais em `tutorial/` foram gerados por `scripts/generate-tutorial-audio.sh` com voz **Microsoft Thalita Multilingual (pt-BR)** via Edge TTS + **OGG/Opus** (Safari iOS) e **MP3** como fallback.

## SFX de gameplay

Arquivos em `sfx/*.ogg` são gerados por `scripts/generate-sfx.sh` e reproduzidos por `lib/audio/soundManager.ts` (com fallback sintético se o decode falhar).

Para substituir por locução profissional de estúdio, grave no mesmo padrão de nome:

- `welcome.ogg` / `welcome.mp3`
- `aim.ogg` / `aim.mp3`
- `progress.ogg` / `progress.mp3`
- `bomb.ogg` / `bomb.mp3`
- `stone.ogg` / `stone.mp3`
- `done.ogg` / `done.mp3`

Textos alinhados em `lib/tutorial/script.ts` (`TUTORIAL_VOICES`).

Se os arquivos não existirem, o app usa fallback de **TTS do navegador**.