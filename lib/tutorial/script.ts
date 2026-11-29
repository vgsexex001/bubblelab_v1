import type { TutorialStep } from "@/stores/tutorialStore";

export const TUTORIAL_VOICES: Record<TutorialStep, string> = {
  welcome:
    "Bem-vindo ao Bubble Cash. Vou te mostrar rapidinho como jogar.",
  aim: "Toque na tela, arraste para mirar e solte para lançar a bolha.",
  progress:
    "Junte três ou mais bolhas da mesma cor para estourar. Cada acerto ajuda a preencher a sua barra de progresso.",
  bomb: "Essa é a bomba. Acerte nela para explodir as bolhas ao redor.",
  stone:
    "Essa é a pedra. Ela não estoura com o tiro. Ela só cai quando ficar sem apoio.",
  done: "Pronto. Agora você já sabe como jogar.",
};

export const TUTORIAL_COPY: Record<
  TutorialStep,
  { title?: string; body: string; primary?: string; secondary?: string }
> = {
  welcome: {
    title: "Bem-vindo ao Bubble Cash!",
    body: "Este é o tutorial onde você aprende a jogar e aumenta suas chances na partida valendo.",
    primary: "COMEÇAR TREINO",
    secondary: "PULAR TUTORIAL",
  },
  aim: {
    body: "Toque na tela e segure, arraste para mirar e solte para atirar! Acerte uma fileira com mais de três bolinhas da mesma cor para estourar a fileira!",
  },
  progress: {
    body: "Isso! Cada estouro avança seu progresso. Essa barra é a sua meta — encha ela para concluir a rodada.",
  },
  bomb: {
    body: "Essa é a bomba. Atire nela para explodir as bolhas ao redor!",
  },
  stone: {
    body: "Essa é a pedra. Ela não estoura com o tiro! Ela só cai se ficar solta.",
  },
  done: {
    body: "Treino concluído. Boa sorte!",
    primary: "JOGAR",
  },
};