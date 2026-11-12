/** Explicit opt-in development aid; never substitutes for a missing production asset. */
export function speakInDevelopment(text: string, enabled: boolean): boolean {
  if (!enabled || process.env.NODE_ENV === 'production' || typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
  const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'zh-CN';
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance); return true;
}
