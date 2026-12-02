export type Screen = 'consent' | 'menu' | 'store' | 'results' | 'call';
export type Phase = 'pre' | 'practice' | 'post';
export type StoreStep = 'home' | 'results' | 'product' | 'cart' | 'shipping' | 'payment' | 'done';
export type Verdict = 'scam' | 'legit';
export type Answer = 'continue' | 'suspicious' | 'unsure';
export type MomentChannel = 'popup' | 'email' | 'whatsapp' | 'chat' | 'page';
export type SignalKind =
  | 'urgency' | 'too_good' | 'fake_domain' | 'off_site_payment'
  | 'asks_code' | 'asks_data' | 'unknown_sender' | 'impersonation' | 'trust_sign';

export interface Product {
  id: string; name: string; category: string; price: number; oldPrice?: number;
  shippingDays: number; rating: number; description: string; icon: string;
}
export interface Task {
  id: string; phase: Phase; goal: string; targetProductId: string;
  guided: boolean; momentIds: string[];
}
export interface Signal { kind: SignalKind; quote: string; explanation: string }
export interface Moment {
  id: string; atStep: StoreStep; channel: MomentChannel; sender?: string;
  title: string; body: string; fakeDomain?: string; verdict: Verdict;
  signals: Signal[]; summary: string; whatToDo: string;
  source: { name: string; url: string }; verified: boolean;
}
export interface GuideHint { step: StoreStep; instruction: string; target: string }
export interface MomentAnswer { momentId: string; answer: Answer; verdict: Verdict }
export interface TaskRecord {
  taskId: string; phase: Phase; completed: boolean;
  helpUsed: number; steps: number; answers: MomentAnswer[];
}
export interface PhaseScore {
  completed: boolean; helpUsed: number; steps: number;
  scamsTotal: number; scamsDetected: number; scamsUnsure: number; scamsMissed: number;
  legitTotal: number; falseAlarms: number;
}
