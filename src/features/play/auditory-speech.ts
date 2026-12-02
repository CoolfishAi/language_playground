/** Thin SpeechSynthesis wrapper used by E1/E2. Browser voices vary by device. */

export interface SpeechStream {
  supported: boolean;
  speak(text: string, rate?: number): void;
  cancel(): void;
}

export function createSpeechStream(enabled = true): SpeechStream {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, speak: () => {}, cancel: () => {} };
  }

  const synth = window.speechSynthesis;
  const pending: SpeechSynthesisUtterance[] = [];

  const chooseVoice = (): SpeechSynthesisVoice | null => {
    const voices = synth.getVoices();
    return voices.find(voice => /^zh(-|_)/i.test(voice.lang))
      ?? voices.find(voice => /chinese|mandarin/i.test(voice.name))
      ?? null;
  };

  return {
    supported: true,
    speak: (text: string, rate = 1): void => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.pitch = 1;
      utterance.rate = Math.max(0.5, Math.min(2, rate));
      const voice = chooseVoice();
      if (voice) utterance.voice = voice;
      pending.push(utterance);
      const forget = (): void => {
        const index = pending.indexOf(utterance);
        if (index >= 0) pending.splice(index, 1);
      };
      utterance.onend = forget;
      utterance.onerror = forget;
      synth.speak(utterance);
    },
    cancel: (): void => {
      pending.length = 0;
      synth.cancel();
    },
  };
}
