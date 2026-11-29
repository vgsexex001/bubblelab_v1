import type { TutorialStep } from "@/stores/tutorialStore";

export const TUTORIAL_VOICES: Record<TutorialStep, string> = {
  welcome:
    "Olá! Bem-vindo ao Bubble Cash. Neste treino você vai aprender o jogo sem usar saldo de verdade.",
  aim: "Segure na tela, arraste para mirar e solte para atirar a bolha.",
  progress:
    "Quando você alinhar três ou mais bolhas iguais, elas estouram e a barra de progresso sobe.",
  bomb: "Essa bolha é uma bomba. Acerte-a para explodir as vizinhas.",
  stone:
    "A pedra não estoura no tiro. Ela só cai quando fica sem nada segurando em cima.",
  done: "Perfeito! Treino concluído. Agora você já pode jogar.",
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