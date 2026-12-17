// Free voices using the browser's built-in speech engine.
const STYLE = {
  Vikram: { pitch: 0.6, rate: 1.0, voice: 0 },
  Meera: { pitch: 1.3, rate: 1.05, voice: 1 },
  Kabir: { pitch: 1.0, rate: 1.2, voice: 2 },
};

// Returns a promise that resolves when the line has finished.
export function speak(shark, line) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return setTimeout(resolve, 2500);
    const u = new SpeechSynthesisUtterance(line);
    const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    const s = STYLE[shark];
    if (english.length) u.voice = english[s.voice % english.length];
    u.pitch = s.pitch;
    u.rate = s.rate;
    u.onend = u.onerror = resolve;
    speechSynthesis.speak(u);
  });
}

export const hush = () => window.speechSynthesis?.cancel();
