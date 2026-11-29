export type BubbleColor = "red" | "green" | "blue" | "yellow" | "purple" | "orange";

export type TargetOutcome = "win" | "loss" | "near_miss" | "jackpot";

export interface GameEngineCallbacks {
  onOutcome: (outcome: TargetOutcome, score: number) => void;
  onNearMiss: () => void;
  onShotFired: () => void;
}

export interface GameEngineConfig {
  width: number;
  height: number;
  targetOutcome: TargetOutcome;
  multiplier: number;
}