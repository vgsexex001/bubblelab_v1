import type { TutorialStep } from "@/stores/tutorialStore";

export const TUTORIAL_VOICES: Record<TutorialStep, string> = {
  welcome:
    "Treino gratuito para aprender a mirar, combinar cores, bombas e pedras. O saldo real não se move.",
  aim: "Toque na tela, arraste para mirar e solte para atirar.",
  progress: "Três ou mais bolhas da mesma cor estouram. Essa barra é a sua meta.",
  bomb: "Essa é a bomba. Atire nela para explodir as bolhas ao redor.",
  stone: "Essa é a pedra. Ela não estoura com o tiro. Ela só cai se ficar solta.",
  done: "Instruções concluídas. Estes pontos são simulados e não mexem no seu saldo.",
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
    body: "Toque na tela, arraste para mirar e solte para atirar.",
  },
  progress: {
    body: "Três ou mais bolhas da mesma cor estouram. Essa barra é a sua meta.",
  },
  bomb: {
    body: "Essa é a bomba. Atire nela para explodir as bolhas ao redor.",
  },
  stone: {
    body: "Essa é a pedra. Ela não estoura com o tiro. Ela só cai se ficar solta.",
  },
  done: {
    body: "Instruções concluídas. Estes pontos são simulados e não mexem no seu saldo.",
    primary: "JOGAR",
  },
};