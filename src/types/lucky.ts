export type SpinSpeed = 'fast' | 'normal' | 'suspense';

export interface LuckySettings {
  minNumber: number;
  maxNumber: number;
  totalSpins: number;
  unlimitedSpins: boolean;
  noRepeat: boolean;
  soundEnabled: boolean;
  speed: SpinSpeed;
}

export interface SpinResult {
  id: string;
  number: number;
  spinIndex: number;
  timestamp: number;
}
