export class WeatherAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.rainGain = null;
    this.windGain = null;
    this.snowGain = null;
    this.weather = 'clear';
  }

  ensure() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    const rain = this.ctx.createBufferSource();
    rain.buffer = buffer;
    rain.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.4;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rain.connect(rainFilter).connect(this.rainGain).connect(this.master);
    rain.start();

    const wind = this.ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(windFilter).connect(this.windGain).connect(this.master);
    wind.start();

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(windFilter.frequency);
    lfo.start();

    const snow = this.ctx.createBufferSource();
    snow.buffer = buffer;
    snow.loop = true;
    const snowFilter = this.ctx.createBiquadFilter();
    snowFilter.type = 'highpass';
    snowFilter.frequency.value = 4200;
    this.snowGain = this.ctx.createGain();
    this.snowGain.gain.value = 0;
    snow.connect(snowFilter).connect(this.snowGain).connect(this.master);
    snow.start();

    return true;
  }

  setWeather(name) {
    this.weather = name;
    if (!this.ctx) return;
    const targets = {
      clear: { rain: 0.0, wind: 0.028, snow: 0.0 },
      rain: { rain: 0.22, wind: 0.09, snow: 0.0 },
      snow: { rain: 0.0, wind: 0.05, snow: 0.075 },
      storm: { rain: 0.3, wind: 0.26, snow: 0.0 },
    }[name] ?? { rain: 0, wind: 0, snow: 0 };

    const now = this.ctx.currentTime;
    this.rainGain.gain.setTargetAtTime(targets.rain, now, 0.9);
    this.windGain.gain.setTargetAtTime(targets.wind, now, 1.1);
    this.snowGain.gain.setTargetAtTime(targets.snow, now, 1.2);
  }

  async toggle() {
    if (!this.ensure()) return false;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.32 : 0, now, 0.35);
    if (this.enabled) this.setWeather(this.weather);
    return this.enabled;
  }

  thunder() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.5, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now + 1.9);

    const rumble = this.ctx.createOscillator();
    rumble.type = 'sine';
    rumble.frequency.value = 38;
    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.15, now + 0.08);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    rumble.connect(rumbleGain).connect(this.master);
    rumble.start(now);
    rumble.stop(now + 1.5);
  }

  detent() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1500, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.035);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}
