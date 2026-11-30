import type { TutorialStep } from "@/stores/tutorialStore";

export const TUTORIAL_VOICES: Record<TutorialStep, string> = {
  welcome:
    "Olá! Bem-vindo ao Bubble Cash. Aqui você aprende a jogar num treino gratuito, sem mexer no seu saldo.",
  aim: "Toque na tela, arraste para mirar e solte para disparar a bolha colorida.",
  progress:
    "Combine três ou mais bolhas da mesma cor: elas estouram e sua barra de progresso avança.",
  bomb: "Esta é a bomba. Acerte nela para explodir as bolhas ao redor.",
  stone:
    "A pedra não estoura com o tiro. Ela só cai quando deixa de ter suporte em cima.",
  done: "Ótimo trabalho! Treino finalizado. Agora é só começar a jogar de verdade.",
};

export const TUTORIAL_COPY: Record<
  TutorialStep,
  { title?: string; body: string; primary?: string; secondary?: string }
> = {
  welcome: {
    title: "Bem-vindo ao Bubble Cash!",
    body: "Treino gratuito para aprender a mirar, combinar cores, bombas e pedras. O saldo real não se move.",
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