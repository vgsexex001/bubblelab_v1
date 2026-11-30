import test from "node:test";
import assert from "node:assert/strict";

const pending = [];

class FakeAudio {
  constructor() {
    this.src = "";
    this.paused = true;
    this.ended = false;
    this.currentTime = 0;
    this.volume = 1;
    FakeAudio.current = this;
  }

  setAttribute() {}

  canPlayType(type) {
    return String(type).includes("ogg") ? "probably" : "";
  }

  pause() {
    this.paused = true;
  }

  play() {
    this.paused = false;
    FakeAudio.plays.push(this.src);
    return new Promise((resolve, reject) => {
      pending.push({ resolve, reject, src: this.src });
    });
  }
}

FakeAudio.plays = [];
FakeAudio.current = null;

globalThis.Audio = FakeAudio;
globalThis.window = {
  speechSynthesis: {
    cancel() {},
    speak() {},
    getVoices() {
      return [];
    },
  },
};

const narration = await import("../../lib/audio/tutorialNarration.ts");

function reset() {
  pending.length = 0;
  FakeAudio.plays = [];
  narration.stopTutorialNarration();
}

test("trocar de etapa cancela a narração anterior", async () => {
  reset();
  narration.playTutorialNarration("welcome", 1, true);
  narration.playTutorialNarration("aim", 1, true);
  assert.equal(FakeAudio.current.src.includes("aim"), true);
  pending[0].resolve();
  await Promise.resolve();
  assert.equal(FakeAudio.current.paused, false);
  assert.equal(FakeAudio.current.src.includes("aim"), true);
  pending[1].resolve();
  await Promise.resolve();
  assert.deepEqual(
    FakeAudio.plays.map((src) => src.split("/").pop()),
    ["welcome.ogg", "aim.ogg"]
  );
});

test("repetir toca a etapa atual outra vez e ignora um disparo duplicado", async () => {
  reset();
  narration.playTutorialNarration("aim", 1, true);
  pending[0].resolve();
  await Promise.resolve();
  narration.playTutorialNarration("aim", 1, false);
  assert.equal(pending.length, 1);
  narration.replayNarration("aim");
  assert.equal(pending.length, 2);
  pending[1].resolve();
  await Promise.resolve();
  assert.equal(FakeAudio.plays.filter((src) => src.includes("aim")).length, 2);
});

test("formato recusado tenta o próximo sem reabrir a etapa antiga", async () => {
  reset();
  narration.playTutorialNarration("bomb", 1, true);
  pending[0].reject(new Error("formato"));
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(FakeAudio.current.src.includes("bomb.mp3"), true);
  pending[1].resolve();
  await Promise.resolve();
  assert.equal(FakeAudio.current.paused, false);
});
