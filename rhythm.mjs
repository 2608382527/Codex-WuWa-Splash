// Local time-domain alternative to spectral onset detection. The thresholds use
// relative energy and peak spacing, as in librosa's split and peak_pick tools.
// Only the 10 ms RMS envelope is cached; an AudioBuffer can be garbage collected.
const cache = new WeakMap();
const HZ = 100;
function envelope(buffer) {
  if (cache.has(buffer)) return cache.get(buffer);
  const rate = buffer.sampleRate || 48000;
  const frames = Math.ceil((buffer.length || buffer.getChannelData(0).length) / rate * HZ);
  const energy = new Float32Array(frames);
  for (let ch=0; ch<Math.min(2,buffer.numberOfChannels); ch++) {
    const samples = buffer.getChannelData(ch);
    for (let i=0; i<frames; i++) {
      const first = Math.floor(i*rate/HZ), last = Math.min(samples.length, Math.floor((i+1)*rate/HZ));
      let sum = 0;
      for (let k=first; k<last; k++) sum += samples[k]*samples[k];
      const rms = Math.sqrt(sum/Math.max(1,last-first));
      if (rms > energy[i]) energy[i] = rms;
    }
  }
  cache.set(buffer,energy);
  return energy;
}

// Suppress nearby syllables in order of strength, then return chronological times.
function spaced(candidates, delay, count) {
  const keep = [];
  for (const x of candidates.sort((a,b)=>b.strength-a.strength)) {
    if (keep.every(at=>Math.abs(at-x.at)>=delay)) keep.push(x.at);
    if (keep.length===count) break;
  }
  return keep.sort((a,b)=>a-b).map(at=>at/HZ);
}

export function analyzeRhythm(clips, requested=true) {
  const none = {enabled:false,peaks:[],pauses:[],accents:[]};
  const voiced = clips.filter(a=>a.buffer && a.gain>0);
  if (!voiced.length) return none;
  // Combine power after envelope changes. A pause in one overlapping line
  // shouldn't count as a pause while the other line is still speaking.
  const duration = Math.max(...voiced.map(a=>a.start+a.seconds));
  const power = new Float32Array(Math.ceil(duration*HZ)+1);
  for (const a of voiced) {
    const energy = envelope(a.buffer), base = Math.round(a.start*HZ);
    for (let i=0; i<energy.length && i+base<power.length; i++) {
      const t = (i+.5)/HZ;
      const fade = Math.min(1, a.fadeIn ? t/a.fadeIn : 1, a.fadeOut ? Math.max(0,a.seconds-t)/a.fadeOut : 1);
      const value = energy[i]*a.gain*fade;
      power[base+i] += value*value;
    }
  }
  const levels = new Float32Array(power.length);
  let peak = 0;
  for (let i=0;i<levels.length;i++) {
    const e = (power[i-1]||0)+2*power[i]+(power[i+1]||0);
    peak = Math.max(peak,levels[i]=Math.sqrt(e*.25));
  }
  if (peak < .001) return none;
  const floor = Math.max(.0005,peak*.06);
  const pauses = [], candidates = [];
  let last = -1;
  for (let i=0; i<levels.length; i++) {
    const level = levels[i];
    if (level<floor || power[i]===0) continue;
    const gap = last<0 ? 0 : i-last-1;
    if (gap>=16) pauses.push((last+i)/(2*HZ));
    last=i;
    if (level<peak*.16 || level<levels[i-1] || level<levels[i+1]) continue;
    const before = ((levels[i-4]||0)+(levels[i-7]||0)+(levels[i-10]||0))/3;
    const rise = level-before;
    if (rise>peak*.09) candidates.push({at:i, strength:.65*rise+.35*level});
  }
  const peaks = spaced(candidates,24,24);
  const accents = requested ? spaced(candidates,45,8) : [];
  return {enabled:requested && !!(accents.length || pauses.length), peaks, pauses, accents};
}
