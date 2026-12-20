export const HOTKEYS = 'QWERASDFZXCVTYUI'.split('');
export const PAD_COUNT = { '2x2': 4, '3x4': 12, '4x4': 16 };
export const STEP_COUNT = 16;
export const MAX_SCENES = 8;
export const MAX_SONG_CLIPS = 64;
export const MAX_SONG_BARS = 256;
export const MAX_MELODY_STEPS = MAX_SONG_BARS * STEP_COUNT;
export const MAX_REVERSED_AUDIO_BYTES = 64 * 1024 * 1024;
export const MAX_MEDIA_BYTES = 80 * 1024 * 1024;
export const RECORDING_STORAGE_RESERVE_BYTES = 256 * 1024;
export const MAX_TRANSCRIPT_WORDS = 1000;
export const MAX_VOICE_PHRASES = 8;
export const MAX_VOCAL_LAYERS = 16;
export const MAX_MELODY_NOTES = 128;
export const MAX_MELODY_CLIPS = 16;
export const MAX_MELODY_EXPORT_NOTES = 65536;

/** Copy a MIDI phrase and its placement without sharing editable note objects. */
export function duplicateMelodyClip(clips, sourceId, newId) {
  if (!Array.isArray(clips) || clips.length >= MAX_MELODY_CLIPS ||
      typeof newId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(newId) ||
      clips.some(clip => clip.id === newId)) return null;
  const source = clips.find(clip => clip.id === sourceId);
  if (!source) return null;
  const suffix = ' copy';
  return { ...source, id: newId, name: String(source.name).slice(0, 48 - suffix.length) + suffix,
    notes: (source.notes || []).map(note => ({ ...note })) };
}
export const HARMONY_INTERVALS = [-12, -7, -5, -4, -3, 3, 4, 5, 7, 12];
export const MELODY_ROOTS = Object.freeze(['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']);
export const MELODY_SCALES = Object.freeze({
  major: Object.freeze([0,2,4,5,7,9,11]),
  'natural-minor': Object.freeze([0,2,3,5,7,8,10]),
  'major-pentatonic': Object.freeze([0,2,4,7,9]),
  'minor-pentatonic': Object.freeze([0,3,5,7,10])
});

// Keep a small headroom for IndexedDB/container overhead and the final
// MediaRecorder chunk, which may arrive after stop() is requested.
export function localRecordingBudget(usedBytes, estimate = null, maxBytes = MAX_MEDIA_BYTES) {
  const used = Number.isFinite(usedBytes) ? Math.max(0, usedBytes) : maxBytes;
  let remaining = Math.max(0, maxBytes - used);
  if (Number.isFinite(estimate?.quota) && Number.isFinite(estimate?.usage)) {
    remaining = Math.min(remaining, Math.max(0, estimate.quota - estimate.usage));
  }
  return Math.max(0, remaining - Math.min(RECORDING_STORAGE_RESERVE_BYTES, remaining));
}

// Journaled takes coexist with their finished source while the final project
// transaction is written. Reserve enough headroom for that temporary copy.
export function localJournaledRecordingBudget(usedBytes, estimate = null, maxBytes = MAX_MEDIA_BYTES) {
  const used=Number.isFinite(usedBytes)?Math.max(0,usedBytes):maxBytes;
  let remaining=Math.max(0,maxBytes-used);
  if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage))remaining=Math.min(remaining,Math.max(0,estimate.quota-estimate.usage));
  return Math.max(0,Math.floor(remaining/2)-Math.min(RECORDING_STORAGE_RESERVE_BYTES,Math.floor(remaining/2)));
}

export function createBoundedRecordingCapture(byteLimit, stopAtBytes = byteLimit) {
  const chunks = [];
  let bytes = 0;
  let stoppedForStorage = false;
  let truncated = false;
  return {
    add(chunk) {
      if (truncated || !chunk?.size || bytes + chunk.size > byteLimit) {
        truncated = true;
        stoppedForStorage = true;
        return false;
      }
      chunks.push(chunk);
      bytes += chunk.size;
      if (bytes >= stopAtBytes) stoppedForStorage = true;
      return true;
    },
    get shouldStop() { return stoppedForStorage; },
    get chunks() { return chunks; },
    get bytes() { return bytes; },
    get stoppedForStorage() { return stoppedForStorage; }
  };
}
export const RAP_BAR_COUNT = 16;
export const VIDEO_ASPECTS = { '4:3':[960,720], '16:9':[960,540], '9:16':[540,960], '1:1':[720,720] };
export const DEMO_SOUNDS = Object.freeze([
  Object.freeze({id:'kick',name:'Kick',category:'Drums'}),
  Object.freeze({id:'snare',name:'Snare',category:'Drums'}),
  Object.freeze({id:'hat',name:'Hi-hat',category:'Drums'}),
  Object.freeze({id:'clap',name:'Clap',category:'Drums'}),
  Object.freeze({id:'tom',name:'Tom',category:'Drums'}),
  Object.freeze({id:'sub-bass',name:'Sub bass',category:'Bass'}),
  Object.freeze({id:'pluck-bass',name:'Pluck bass',category:'Bass'}),
  Object.freeze({id:'chord',name:'Chord',category:'Keys'}),
  Object.freeze({id:'bell',name:'Bell',category:'Keys'}),
  Object.freeze({id:'sweep',name:'Sweep',category:'FX'})
]);
const DEMO_SOUND_IDS = new Set(DEMO_SOUNDS.map(sound=>sound.id));

export const makeVideoDirection = () => ({ aspect:'4:3', shots:Array.from({length:STEP_COUNT},()=>({mode:'auto',pads:[]})) });
export function normaliseVideoDirection(value) {
  const raw=value && typeof value==='object'?value:{};
  return {
    aspect:Object.hasOwn(VIDEO_ASPECTS,raw.aspect)?raw.aspect:'4:3',
    shots:Array.from({length:STEP_COUNT},(_,step)=>{
      const shot=raw.shots?.[step]||{};
      return {mode:['auto','solo','grid','black'].includes(shot.mode)?shot.mode:'auto',
        pads:[...new Set((Array.isArray(shot.pads)?shot.pads:[]).filter(id=>Number.isInteger(id)&&id>=0&&id<16))].slice(0,16)};
    })
  };
}
export function directedPads(shot, active, padCount=12) {
  if(!shot||shot.mode==='auto')return [...new Set(active.filter(id=>Number.isInteger(id)&&id>=0&&id<padCount))];
  if(shot.mode==='black')return [];
  const chosen=(shot.pads||[]).filter(id=>Number.isInteger(id)&&id>=0&&id<padCount);
  return shot.mode==='solo'?chosen.slice(0,1):[...new Set(chosen)];
}

export const makeVoiceData = () => ({
  transcripts: [], phrases: [], wordRemix:{events:[]}, layers: [], videoLayers: [], melody: { tuning: 440, key:0, scale:'major', notes: [], clips:[], activeClipId:'', followBeat:false },
  rap: { scheme: 'AABB', bars: Array(RAP_BAR_COUNT).fill(''), flow:Array.from({length:RAP_BAR_COUNT},()=>Array(16).fill(false)) }
});

function normaliseVoice(value) {
  const source = value && typeof value === 'object' ? value : {};
  const transcripts = Array.isArray(source.transcripts) ? source.transcripts.slice(0, 16).map(item => ({
    id: String(item?.id || crypto.randomUUID?.() || Math.random().toString(36).slice(2)).slice(0, 80),
    sourcePad: clamp(item?.sourcePad ?? 0, 0, 15),
    words: (Array.isArray(item?.words) ? item.words : []).slice(0, MAX_TRANSCRIPT_WORDS).map((word, index) => ({
      id: String(word?.id || `${item?.id || 'word'}-${index}`).slice(0, 100),
      text: String(word?.text || '').slice(0, 120),
      start: clamp(word?.start ?? 0, 0, 3600), end: clamp(word?.end ?? 0, 0, 3600),
      selected: Boolean(word?.selected), score: Number.isFinite(word?.score) ? clamp(word.score, 0, 1) : null
    })).filter(word => word.text)
  })) : [];
  const phrases = Array.isArray(source.phrases) ? source.phrases.slice(0, MAX_VOICE_PHRASES).map(phrase => {
    const crossfadeMs = clamp(phrase?.crossfadeMs ?? 0, 0, 250);
    return {
      id: String(phrase?.id || Math.random().toString(36).slice(2)).slice(0, 80),
      name: String(phrase?.name || 'Phrase').slice(0, 48),
      gapMs: crossfadeMs ? 0 : clamp(phrase?.gapMs ?? 35, 0, 500),
      crossfadeMs,
      words: (Array.isArray(phrase?.words) ? phrase.words : []).slice(0, MAX_TRANSCRIPT_WORDS).map(word => ({
        text: String(word?.text || '').slice(0, 120), sourcePad: clamp(word?.sourcePad ?? 0, 0, 15),
        start: clamp(word?.start ?? 0, 0, 3600), end: clamp(word?.end ?? 0, 0, 3600)
      })).filter(word => word.text && word.end > word.start)
    };
  }) : [];
  const remixSource = source.wordRemix && typeof source.wordRemix === 'object' ? source.wordRemix : {};
  const occupiedRemixSteps = new Set();
  const wordRemix = { followTransport:Boolean(remixSource.followTransport), events: (Array.isArray(remixSource.events) ? remixSource.events : []).slice(0, 64).flatMap((event,index) => {
    const transcriptId = String(event?.transcriptId || '').slice(0,80), wordId = String(event?.wordId || '').slice(0,100);
    const transcript = transcripts.find(item => item.id === transcriptId), rawStep = Number(event?.step);
    if (!Number.isInteger(rawStep) || rawStep < 0 || rawStep >= 64) return [];
    const step = rawStep;
    if (!transcript || !transcript.words.some(word => word.id === wordId) || occupiedRemixSteps.has(step)) return [];
    occupiedRemixSteps.add(step);
    return [{ id:String(event?.id || `word-event-${index+1}`).slice(0,80), transcriptId, wordId, step, pitch:clamp(event?.pitch??0,-12,12), lengthPercent:Math.round(clamp(event?.lengthPercent??100,25,100)) }];
  }) };
  const layers = Array.isArray(source.layers) ? source.layers.slice(0, MAX_VOCAL_LAYERS).map((layer, index) => ({
    id: String(layer?.id || `vocal-${index + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `vocal-${index + 1}`,
    name: String(layer?.name || `Vocal take ${index + 1}`).slice(0, 48),
    origin: ['recording','import','harmony'].includes(layer?.origin) ? layer.origin : (layer?.sourceId && layer.sourceId !== layer.id ? 'harmony' : 'recording'),
    startStep: clamp(layer?.startStep ?? 0, 0, 4096),
    placementEndBar:Number.isFinite(layer?.placementEndBar)?clamp(Math.round(layer.placementEndBar),1,MAX_SONG_BARS):null,
    repeatEnabled:Boolean(layer?.repeatEnabled), repeatEveryBars:clamp(Math.round(layer?.repeatEveryBars??1),1,MAX_SONG_BARS),
    repeatPhaseBars:clamp(Math.round(layer?.repeatPhaseBars??0),0,MAX_SONG_BARS-1),
    audibleLengthBars:Number.isFinite(layer?.audibleLengthBars)?clamp(layer.audibleLengthBars,1/16,MAX_SONG_BARS):null,
    reverseEnabled:Boolean(layer?.reverseEnabled),
    trimStartSec: clamp(layer?.trimStartSec ?? 0, 0, 3599.99),
    trimEndSec: layer?.trimEndSec==null?null:clamp(layer.trimEndSec, 0.01, 3600),
    gain: clamp(layer?.gain ?? 1, 0, 1.5),
    muted: Boolean(layer?.muted), solo: Boolean(layer?.solo),
    sourceId: String(layer?.sourceId || layer?.id || `vocal-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64),
    pitch:clamp(layer?.pitch ?? 0,-12,12)
  })) : [];
  const videoLayers = Array.isArray(source.videoLayers) ? source.videoLayers.slice(0, MAX_VOCAL_LAYERS).map((layer,index) => ({
    id:String(layer?.id || `video-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64) || `video-${index+1}`,
    name:String(layer?.name || `Video track ${index+1}`).slice(0,48),
    origin:['recording','import'].includes(layer?.origin)?layer.origin:'import', startStep:clamp(layer?.startStep ?? 0,0,4096),
    placementEndBar:Number.isFinite(layer?.placementEndBar)?clamp(Math.round(layer.placementEndBar),1,MAX_SONG_BARS):null,
    repeatEnabled:Boolean(layer?.repeatEnabled), repeatEveryBars:clamp(Math.round(layer?.repeatEveryBars??1),1,MAX_SONG_BARS),
    repeatPhaseBars:clamp(Math.round(layer?.repeatPhaseBars??0),0,MAX_SONG_BARS-1),
    audibleLengthBars:Number.isFinite(layer?.audibleLengthBars)?clamp(layer.audibleLengthBars,1/16,MAX_SONG_BARS):null,
    trimStartSec:clamp(layer?.trimStartSec ?? 0,0,10799.99),
    trimEndSec:layer?.trimEndSec==null?null:clamp(layer.trimEndSec,0.01,10800),
    durationSec:clamp(layer?.durationSec ?? 0,0,10800), type:String(layer?.type || 'video/webm').slice(0,80),
    includeAudio:Boolean(layer?.includeAudio),audioGain:clamp(layer?.audioGain ?? 1,0,1.5)
  })) : [];
  const melodySource = source.melody && typeof source.melody === 'object' ? source.melody : {};
  const normaliseMelodyNotes=(items,limit=MAX_MELODY_STEPS)=>Array.isArray(items)?items.slice(0,MAX_MELODY_NOTES).map(note=>{
    const step=clamp(Math.round(note?.step??0),0,limit-1);
    return {midi:clamp(Math.round(note?.midi??60),24,108),step,duration:clamp(note?.duration??1,.125,limit-step),velocity:clamp(Math.round(note?.velocity??96),1,127),word:String(note?.word||'').slice(0,120),layer:note?.layer==='harmony'?'harmony':'lead'};
  }):[];
  const notes=normaliseMelodyNotes(melodySource.notes);
  const clips=Array.isArray(melodySource.clips)?melodySource.clips.slice(0,MAX_MELODY_CLIPS).map((clip,index)=>{
    const patternBars=clamp(Math.round(clip?.patternBars??1),1,MAX_SONG_BARS);
    return {
      id:String(clip?.id||`midi-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64)||`midi-${index+1}`,
      name:String(clip?.name||`MIDI clip ${index+1}`).slice(0,48),
      notes:normaliseMelodyNotes(clip?.notes,patternBars*STEP_COUNT),
      startStep:clamp(Math.round(clip?.startStep??0),0,MAX_MELODY_STEPS-1),
      patternBars,
      repeatEnabled:Boolean(clip?.repeatEnabled),
      repeatEveryBars:clamp(Math.round(clip?.repeatEveryBars??patternBars),1,MAX_SONG_BARS),
      repeatPhaseBars:clamp(Math.round(clip?.repeatPhaseBars??0),0,MAX_SONG_BARS-1),
      placementEndBar:Number.isFinite(clip?.placementEndBar)?clamp(Math.round(clip.placementEndBar),1,MAX_SONG_BARS):null
    };
  }):[];
  const rapSource = source.rap && typeof source.rap === 'object' ? source.rap : {};
  return {
    transcripts, phrases, wordRemix, layers, videoLayers,
    melody: {
      tuning: clamp(melodySource.tuning ?? 440, 400, 480),
      key: clamp(Math.round(melodySource.key ?? 0), 0, 11),
      scale: Object.hasOwn(MELODY_SCALES, melodySource.scale) ? melodySource.scale : 'major',
      harmonyInterval: HARMONY_INTERVALS.includes(Number(melodySource.harmonyInterval)) ? Number(melodySource.harmonyInterval) : 3,
      followBeat:Boolean(melodySource.followBeat),
      notes, clips,
      activeClipId:clips.some(clip=>clip.id===melodySource.activeClipId)?melodySource.activeClipId:''
    },
    rap: {
      scheme: ['AABB', 'ABAB', 'AAAA', 'FREE'].includes(rapSource.scheme) ? rapSource.scheme : 'AABB',
      bars: Array.from({ length: RAP_BAR_COUNT }, (_, index) => String(rapSource.bars?.[index] || '').slice(0, 500)),
      flow:Array.from({length:RAP_BAR_COUNT},(_,bar)=>Array.from({length:16},(_,step)=>Boolean(rapSource.flow?.[bar]?.[step])))
    }
  };
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

/** Apply a sixteenth-note gesture to a placed audio/video source without mutating raw media.
 * Moving preserves its source crop. Trim-in advances the Song position so the
 * right-hand contents stay aligned; trim-out adjusts only the source end.
 */
export function editSongTrackOnTimeline(layer, gesture, offsetSteps, rawDuration, bpm) {
  const unchanged={...layer};
  const steps=Number.isFinite(Number(offsetSteps))?Math.round(Number(offsetSteps)):0;
  const startStep=Math.round(clamp(layer?.startStep??0,0,4095));
  const duration=Math.max(0,Number(rawDuration)||0);
  if(!steps||!['move','trim-left','trim-right'].includes(gesture))return unchanged;
  if(gesture==='move')return {...layer,startStep:Math.round(clamp(startStep+steps,0,4095))};
  if(!duration)return unchanged;
  const stepSeconds=60/clamp(bpm,40,240)/4;
  const crop=vocalLayerClip(layer,duration);
  const minDuration=.01;
  const roundSeconds=value=>Math.round(value*1000)/1000;
  if(gesture==='trim-left'){
    const reveal=Math.floor((crop.start+1e-9)/stepSeconds);
    const consume=Math.max(0,Math.floor((crop.end-crop.start-minDuration+1e-9)/stepSeconds));
    const n=Math.max(-Math.min(reveal,startStep),Math.min(consume,Math.min(4095-startStep,steps)));
    const snapped=steps<0?Math.max(-Math.min(reveal,startStep),steps):n;
    return {...layer,startStep:startStep+snapped,trimStartSec:roundSeconds(crop.start+snapped*stepSeconds)};
  }
  const reveal=Math.max(0,Math.floor((duration-crop.end+1e-9)/stepSeconds));
  const consume=Math.max(0,Math.floor((crop.end-crop.start-minDuration+1e-9)/stepSeconds));
  const applied=clamp(steps,-consume,reveal);
  return {...layer,trimEndSec:roundSeconds(crop.end+applied*stepSeconds)};
}

// The raw take is immutable. Crops are source-relative seconds while startStep
// positions the audible portion on the sequencer timeline.
export function vocalLayerClip(layer, rawDuration) {
  const duration=Number.isFinite(rawDuration)?Math.max(0,rawDuration):0;
  if(!duration)return {start:0,end:0,duration:0};
  const start=clamp(layer?.trimStartSec??0,0,Math.max(0,duration-.01));
  const end=layer?.trimEndSec==null?duration:clamp(layer.trimEndSec,Math.min(duration,start+.01),duration);
  return {start,end,duration:end-start};
}

export function songVideoPositionAtStep(layer, absoluteStep, bpm, songBars=0) {
  if (!layer || !Number.isFinite(absoluteStep)) return null;
  const startStep=clamp(layer.startStep ?? 0,0,4096);
  const trimStart=clamp(layer.trimStartSec ?? 0,0,10799.99);
  const trimEnd=clamp(layer.trimEndSec ?? layer.durationSec ?? 0,0.01,10800);
  const secondsPerStep=60/clamp(bpm,40,240)/4;
  if(trimEnd<=trimStart)return null;
  if(songBars>0){
    const songEndBar=clamp(Math.round(songBars),0,MAX_SONG_BARS);
    const endBar=Math.min(songEndBar,Number.isFinite(layer.placementEndBar)?clamp(Math.round(layer.placementEndBar),1,MAX_SONG_BARS):songEndBar);
    if(absoluteStep>=endBar*STEP_COUNT)return null;
  }
  let elapsedSteps=absoluteStep-startStep;
  if(layer.repeatEnabled&&songBars>0){
    if(absoluteStep>=clamp(Math.round(songBars),0,MAX_SONG_BARS)*STEP_COUNT)return null;
    const firstStart=startStep+clamp(Math.round(layer.repeatPhaseBars??0),0,MAX_SONG_BARS-1)*STEP_COUNT;
    if(absoluteStep<firstStart)return null;
    const period=clamp(Math.round(layer.repeatEveryBars??1),1,MAX_SONG_BARS)*STEP_COUNT;
    elapsedSteps=(absoluteStep-firstStart)%period;
    const audibleBars=Number.isFinite(layer.audibleLengthBars)?clamp(layer.audibleLengthBars,1/16,MAX_SONG_BARS):(trimEnd-trimStart)/(secondsPerStep*STEP_COUNT);
    if(elapsedSteps>=audibleBars*STEP_COUNT)return null;
  } else if(absoluteStep<startStep)return null;
  const sourceTime=trimStart+elapsedSteps*secondsPerStep;
  return sourceTime<trimEnd?sourceTime:null;
}

/** Return source-local playback positions for the audio tracks that should be visible now. */
export function activeSongAudioVisuals(layers, sourceDurations, absoluteStep, bpm, songBars=0) {
  if(!Array.isArray(layers)||!Number.isFinite(absoluteStep))return [];
  const hasSolo=layers.some(layer=>layer?.solo&&!layer?.muted);
  return layers.flatMap(layer=>{
    if(!layer||layer.muted||(hasSolo&&!layer.solo)||Number(layer.gain??1)<=0)return [];
    const duration=sourceDurations instanceof Map?sourceDurations.get(layer.id):sourceDurations?.[layer.id];
    if(!Number.isFinite(duration)||duration<=0)return [];
    const positioned={...layer,trimEndSec:layer.trimEndSec??duration};
    const positionSec=songVideoPositionAtStep(positioned,absoluteStep,bpm,songBars);
    if(positionSec===null)return [];
    const start=clamp(layer.trimStartSec??0,0,duration),end=clamp(layer.trimEndSec??duration,start,duration);
    if(end<=start)return [];
    const sourceProgress=clamp((positionSec-start)/(end-start),0,1),reverse=Boolean(layer.reverseEnabled);
    return [{id:layer.id,name:String(layer.name||'Audio track'),positionSec:reverse?end-(positionSec-start):positionSec,progress:reverse?1-sourceProgress:sourceProgress,reverse}];
  });
}

/** Build the musical-note lanes that are audible during live Song playback. */
export function songMelodyVisualTracks(melody, absoluteStep, songBars=0) {
  if(!melody?.followBeat||!Array.isArray(melody.notes)||!melody.notes.length||!Number.isFinite(absoluteStep))return [];
  const arrangedBars=clamp(Math.round(songBars),0,MAX_SONG_BARS);
  const arrangedSteps=arrangedBars?arrangedBars*STEP_COUNT:0;
  const lastNoteStep=Math.max(0,...melody.notes.map(note=>clamp(Math.round(note?.step??0),0,MAX_MELODY_STEPS-1)+clamp(note?.duration??1,.125,MAX_MELODY_STEPS)));
  const totalSteps=arrangedSteps||clamp(Math.ceil(lastNoteStep),STEP_COUNT,MAX_MELODY_STEPS);
  if(arrangedSteps&&absoluteStep>=arrangedSteps)return [];
  const progress=clamp((arrangedSteps?absoluteStep:absoluteStep%totalSteps)/totalSteps,0,1);
  return ['lead','harmony'].flatMap(layer=>{
    const notes=melody.notes.flatMap(note=>{
      if((note?.layer==='harmony'?'harmony':'lead')!==layer)return [];
      const step=clamp(Math.round(note?.step??0),0,MAX_MELODY_STEPS-1);
      if(step>=totalSteps)return [];
      const duration=Math.min(clamp(note?.duration??1,.125,MAX_MELODY_STEPS),totalSteps-step);
      return [{step,duration,midi:clamp(Math.round(note?.midi??60),24,108),velocity:clamp(Math.round(note?.velocity??96),1,127)}];
    });
    return notes.length?[{layer,name:layer==='lead'?'Melody':'Harmony',notes,totalSteps,progress}]:[];
  });
}

/** Build non-destructive one-shot or repeated playback events for a placed audio clip. */
export function songLayerPlaybackEvents(layer, rawDuration, bpm, songBars=0){
  const crop=vocalLayerClip(layer,rawDuration);
  if(!crop.duration)return [];
  const startStep=clamp(Math.round(layer?.startStep??0),0,4096);
  const totalBars=clamp(Math.round(songBars),0,MAX_SONG_BARS);
  if(!totalBars)return [{startStep,sourceStartSec:crop.start,durationSec:crop.duration}];
  const endBar=Math.min(totalBars,Number.isFinite(layer?.placementEndBar)?clamp(Math.round(layer.placementEndBar),1,MAX_SONG_BARS):totalBars);
  const endStep=endBar*STEP_COUNT;
  if(startStep>=endStep)return [];
  const secondsPerStep=60/clamp(bpm,40,240)/4;
  const oneShotDuration=Math.min(crop.duration,(endStep-startStep)*secondsPerStep);
  if(!layer?.repeatEnabled)return [{startStep,sourceStartSec:crop.start,durationSec:oneShotDuration}];
  const secondsPerBar=60/clamp(bpm,40,240)*4;
  const periodSteps=clamp(Math.round(layer.repeatEveryBars??1),1,MAX_SONG_BARS)*STEP_COUNT;
  const firstStart=startStep+clamp(Math.round(layer.repeatPhaseBars??0),0,MAX_SONG_BARS-1)*STEP_COUNT;
  const audibleSec=Number.isFinite(layer.audibleLengthBars)?clamp(layer.audibleLengthBars,1/16,MAX_SONG_BARS)*secondsPerBar:crop.duration;
  const durationSec=Math.min(crop.duration,audibleSec);
  const events=[];
  for(let onset=firstStart;onset<endStep&&events.length<MAX_SONG_BARS;onset+=periodSteps){
    if(onset<startStep)continue;
    events.push({startStep:onset,sourceStartSec:crop.start,durationSec:Math.min(durationSec,(endStep-onset)*secondsPerStep)});
  }
  return events;
}

/** Expand one MIDI clip to Song-positioned note events without changing its source notes.
 * Phrase length and cycle period are independent; cycle phase is relative to the clip start.
 */
export function melodyClipEvents(clip,songBars=0){
  if(!clip)return [];
  const totalBars=clamp(Math.round(songBars||MAX_SONG_BARS),1,MAX_SONG_BARS);
  const songEnd=totalBars*STEP_COUNT;
  const startStep=clamp(Math.round(clip.startStep??0),0,MAX_MELODY_STEPS-1);
  const endStep=Math.min(songEnd,Number.isFinite(clip.placementEndBar)?Math.max(0,clamp(Math.round(clip.placementEndBar),1,MAX_SONG_BARS)-1)*STEP_COUNT:songEnd);
  if(startStep>=endStep)return [];
  const firstStart=startStep+(clip.repeatEnabled?clamp(Math.round(clip.repeatPhaseBars??0),0,MAX_SONG_BARS-1):0)*STEP_COUNT;
  const period=clamp(Math.round(clip.repeatEveryBars??clip.patternBars??1),1,MAX_SONG_BARS)*STEP_COUNT;
  const events=[];
  for(let cycle=firstStart;cycle<endStep&&events.length<MAX_MELODY_EXPORT_NOTES;cycle+=clip.repeatEnabled?period:MAX_MELODY_STEPS*MAX_SONG_BARS){
    if(cycle<startStep)continue;
    for(const note of (clip.notes||[])){
      if(events.length>=MAX_MELODY_EXPORT_NOTES)break;
      const step=cycle+clamp(Math.round(note.step??0),0,MAX_MELODY_STEPS-1);
      if(step>=endStep||step>=songEnd)continue;
      events.push({...note,step,duration:Math.min(clamp(note.duration??1,.125,MAX_MELODY_STEPS),endStep-step)});
    }
    if(!clip.repeatEnabled)break;
  }
  return events;
}

/** Return MIDI clip notes that begin at this sixteenth step, for low-cost transport scheduling. */
export function melodyClipNotesAtStep(clip,absoluteStep,songBars=0){
  if(!clip||!Number.isFinite(absoluteStep))return [];
  const totalBars=clamp(Math.round(songBars||MAX_SONG_BARS),1,MAX_SONG_BARS),songEnd=totalBars*STEP_COUNT;
  const startStep=clamp(Math.round(clip.startStep??0),0,MAX_MELODY_STEPS-1);
  const endStep=Math.min(songEnd,Number.isFinite(clip.placementEndBar)?Math.max(0,clamp(Math.round(clip.placementEndBar),1,MAX_SONG_BARS)-1)*STEP_COUNT:songEnd);
  if(absoluteStep<startStep||absoluteStep>=endStep)return [];
  const phaseBars=clip.repeatEnabled?clamp(Math.round(clip.repeatPhaseBars??0),0,MAX_SONG_BARS-1):0;
  const firstStart=startStep+phaseBars*STEP_COUNT;
  if(absoluteStep<firstStart)return [];
  const period=clamp(Math.round(clip.repeatEveryBars??clip.patternBars??1),1,MAX_SONG_BARS)*STEP_COUNT;
  return (clip.notes||[]).filter(note=>{
    const onset=firstStart+clamp(Math.round(note.step??0),0,MAX_MELODY_STEPS-1);
    return absoluteStep>=onset&&(clip.repeatEnabled?(absoluteStep-onset)%period===0:absoluteStep===onset);
  }).map(note=>({...note,step:absoluteStep,duration:Math.min(clamp(note.duration??1,.125,MAX_MELODY_STEPS),endStep-absoluteStep)}));
}

export const videoVisualDurationMs = (start, end, speed) => Math.max(180, (Number(end) - Number(start)) / clamp(speed ?? 1, 0.5, 2) * 1000);
export function normaliseRegion(start, end, duration, changed = 'start') {
  const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const gap = Math.min(.05, total);
  let a = clamp(start, 0, Math.max(0, total-gap));
  let b = clamp(end, gap, total);
  if (b-a < gap-1e-9) {
    if (changed === 'end') a = Math.max(0, b-gap);
    else b = Math.min(total, a+gap);
  }
  return {start:a,end:b};
}

export function boundTranscriptWordTimes(words, duration) {
  const limit = Number(duration);
  if (!Array.isArray(words) || !Number.isFinite(limit) || limit <= 0) return [];
  return words.map(word => {
    const start = Number(word?.start), end = Number(word?.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    const boundedStart = clamp(start, 0, limit), boundedEnd = clamp(end, 0, limit);
    if (!String(word?.text || '').trim() || boundedEnd <= boundedStart) return null;
    return { ...word, start: boundedStart, end: boundedEnd };
  }).filter(Boolean);
}

export class CaptureSession {
  constructor() { this.version=0; this.phase='idle'; this.target=null; this.take=null; }
  begin(target) {
    if (!Number.isInteger(target) || target<0 || target>=16 || this.phase!=='idle') return null;
    this.version++; this.target=target; this.take=null; this.phase='ready'; return this.version;
  }
  current(token) { return token===this.version && this.phase!=='idle'; }
  start(token) { if(!this.current(token) || this.phase!=='ready')return false; this.phase='recording'; return true; }
  review(token,take) { if(!this.current(token) || this.phase!=='recording' || !take)return false; this.take=take;this.phase='review';return true; }
  retake(token) { if(!this.current(token) || this.phase!=='review')return false;this.take=null;this.phase='ready';return true; }
  keep(token) { if(!this.current(token) || this.phase!=='review')return null;const result={target:this.target,take:this.take};this.cancel();return result; }
  cancel() { this.version++;this.phase='idle';this.target=null;this.take=null; }
}

// Guards asynchronous device/transport starts against duplicate requests and
// completions that arrive after the user has stopped or navigated away.
// A generation token is deliberately not persisted with project data.
export class AsyncActivity {
  constructor() { this.phase='idle'; this.version=0; }
  begin() {
    if (this.phase!=='idle') return null;
    this.phase='starting'; return ++this.version;
  }
  current(token) { return token!==null && token===this.version && this.phase!=='idle'; }
  activate(token) {
    if (!this.current(token) || this.phase!=='starting') return false;
    this.phase='active'; return true;
  }
  cancel() { this.version++; this.phase='idle'; }
}

export function isPadAudible(pads,id){
  const pad=pads[id];
  return Boolean(pad)&&!pad.muted&&(!pads.some(item=>item.solo)||pad.solo);
}

/** Adjacent separate notes restart a sample; a longer drawn note gates/loops
 * one start. One pad is monophonic, so overlapping note spans are not retained. */
export function normaliseSampleNotes(value) {
  const notes = (Array.isArray(value) ? value : []).slice(0,32)
    .filter(note => Number.isFinite(Number(note?.step)) && Number.isFinite(Number(note?.length)))
    .map(note => {
      const step = Math.round(clamp(note.step,0,STEP_COUNT-1));
      return {step,length:Math.round(clamp(note.length,1,STEP_COUNT-step)),semitones:Math.round(clamp(note.semitones??0,-12,12))};
    }).sort((a,b)=>a.step-b.step);
  const result=[];
  for(const note of notes) {
    if(result.some(other=>other.step<note.step+note.length && note.step<other.step+other.length))continue;
    result.push(note);
  }
  return result;
}
export function setSampleNote(notes, note) {
  const next=normaliseSampleNotes([note])[0];
  if(!next)return normaliseSampleNotes(notes);
  return normaliseSampleNotes([...normaliseSampleNotes(notes).filter(other=>
    other.step+other.length<=next.step || other.step>=next.step+next.length), next]);
}
export function sampleNoteAtStep(notes,step) {
  return (Array.isArray(notes)?notes:[]).find(note=>note.step===step)||null;
}

export const makePad = id => ({
  id, name: `Pad ${String(id + 1).padStart(2, '0')}`, fileName: '', kind: '',
  demoSound:'',
  volume: 0.9, pitch: 0, speed: 1, start: 0, end: 2, muted:false, solo:false,
  stepPlaybackMode:'full', sequenceMode:'steps',sampleNotes:[],
  steps: Array(STEP_COUNT).fill(false), stepOffsets: Array(STEP_COUNT).fill(0)
});
// Reuse the same raw clip with independent trims, without copying patterns,
// mute/solo state or the identity of the source pad.
export function copyPadSound(source, destination) {
  if(!source?.fileName || !destination)throw new Error('Both source media and a destination pad are required');
  return {...destination,
    name:`${source.name} copy`.slice(0,45),fileName:source.fileName,kind:source.kind,
    volume:source.volume,pitch:source.pitch,speed:source.speed,
    start:source.start,end:source.end
  };
}

/** Each song clip points to a saved pattern/scene rather than copying its sounds.
 * A repeated scene keeps the same identity and may appear in several places. */
export function normaliseSong(value) {
  let barsUsed=0;
  const clips=[];
  for(const [index,source] of (Array.isArray(value?.clips)?value.clips:[]).slice(0,MAX_SONG_CLIPS).entries()){
    const sceneId=String(source?.sceneId||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64);
    if(!sceneId||barsUsed>=MAX_SONG_BARS)continue;
    const bars=Math.min(Math.round(clamp(source?.bars??4,1,64)),MAX_SONG_BARS-barsUsed);
    const id=String(source?.id||'song-'+(index+1)).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64)||'song-'+(index+1);
    clips.push({id,sceneId,bars});
    barsUsed+=bars;
  }
  return {clips};
}
/** Move an existing Song clip to a boundary between clips, keeping source scene links intact. */
export function reorderSongClips(clips, clipId, insertionSlot) {
  const next=Array.isArray(clips)?[...clips]:[];
  const index=next.findIndex(clip=>clip?.id===clipId);
  if(index<0)return next;
  const slot=Math.round(clamp(insertionSlot,0,next.length));
  if(slot===index||slot===index+1)return next;
  const [clip]=next.splice(index,1);
  next.splice(slot>index?slot-1:slot,0,clip);
  return next;
}
/** Change only one clip's bar length, never exceeding the saved Song limits. */
export function resizeSongClipBars(clips,clipId,requestedBars){
  const next=Array.isArray(clips)?[...clips]:[];
  const index=next.findIndex(clip=>clip?.id===clipId);
  if(index<0)return next;
  const others=next.reduce((total,clip,i)=>total+(i===index?0:Math.max(0,Number(clip.bars)||0)),0);
  const maximum=Math.max(1,Math.min(64,MAX_SONG_BARS-others));
  next[index]={...next[index],bars:Math.round(clamp(requestedBars,1,maximum))};
  return next;
}
export function songTotalBars(song) {
  return (Array.isArray(song?.clips)?song.clips:[]).reduce((sum,clip)=>sum+Math.max(0,Number(clip.bars)||0),0);
}
export function songSectionAtStep(song,scenes,absoluteStep) {
  if(!Number.isInteger(absoluteStep)||absoluteStep<0)return null;
  let startStep=0;
  for(const clip of song?.clips||[]){
    const duration=Math.max(0,Math.round(clip.bars))*STEP_COUNT;
    if(absoluteStep<startStep+duration) {
      return {clip,scene:(scenes||[]).find(scene=>scene.id===clip.sceneId)||null,
        localStep:(absoluteStep-startStep)%STEP_COUNT,startBar:startStep/STEP_COUNT+1,
        endBar:(startStep+duration)/STEP_COUNT+1,absoluteStep};
    }
    startStep+=duration;
  }
  return null;
}

export const makeProject = () => ({
  version: 1, title: 'Untitled mixtape', layout: '3x4', bpm: 120, demoEnabled: false,
  quantize: 'off', gridDivision:'1/16', pads: Array.from({ length: 16 }, (_, i) => makePad(i)), scenes: [], song:{clips:[]}, voice: makeVoiceData(), video:makeVideoDirection()
});
export function normaliseProject(value) {
  const base = makeProject();
  const layout = PAD_COUNT[value?.layout] ? value.layout : base.layout;
  const pads = base.pads.map((pad, i) => {
    const source = value?.pads?.[i] || {};
    return { ...pad,
      name: String(source.name || pad.name).slice(0, 45),
      fileName: String(source.fileName || '').slice(0, 200),
      kind: ['audio','video','image'].includes(source.kind) ? source.kind : '',
      demoSound: DEMO_SOUND_IDS.has(source.demoSound) ? source.demoSound : '',
      volume: clamp(source.volume ?? pad.volume, 0, 1.5),
      pitch: clamp(source.pitch ?? 0, -12, 12),
      speed: clamp(source.speed ?? 1, 0.5, 2),
      stepPlaybackMode: ['one-step','loop'].includes(source.stepPlaybackMode) ? source.stepPlaybackMode : 'full',
      sequenceMode:source.sequenceMode==='notes'?'notes':'steps',sampleNotes:normaliseSampleNotes(source.sampleNotes),
      start: clamp(source.start ?? 0, 0, 3599.99),
      end: clamp(source.end ?? 2, 0.01, 3600),
      muted: Boolean(source.muted), solo: Boolean(source.solo),
      steps: Array.from({ length: STEP_COUNT }, (_, j) => Boolean(source.steps?.[j])),
      stepOffsets: Array.from({ length: STEP_COUNT }, (_, j) => clamp(source.stepOffsets?.[j] ?? 0, 0, .9999))
    };
  });
  const scenes=Array.isArray(value?.scenes)?value.scenes.slice(0,MAX_SCENES).map((scene,index)=>({
    id:String(scene?.id||`scene-${index+1}`).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64)||`scene-${index+1}`,
    name:String(scene?.name||`Scene ${index+1}`).slice(0,32),
    gridDivision:['1/4','1/8','1/16'].includes(scene?.gridDivision)?scene.gridDivision:'1/16',
    pads:Array.from({length:16},(_,j)=>({
      steps:Array.from({length:STEP_COUNT},(_,k)=>Boolean(scene?.pads?.[j]?.steps?.[k])),
      stepOffsets:Array.from({length:STEP_COUNT},(_,k)=>clamp(scene?.pads?.[j]?.stepOffsets?.[k]??0,0,.9999)),
      stepPlaybackMode:['one-step','loop'].includes(scene?.pads?.[j]?.stepPlaybackMode)?scene.pads[j].stepPlaybackMode:'full',
      sequenceMode:scene?.pads?.[j]?.sequenceMode==='notes'?'notes':'steps',sampleNotes:normaliseSampleNotes(scene?.pads?.[j]?.sampleNotes)
    })),
    videoShots:Array.isArray(scene?.videoShots)?normaliseVideoDirection({shots:scene.videoShots}).shots:null
  })):[];
  return { version: 1, title: String(value?.title || base.title).slice(0, 80), layout,
    demoEnabled: Boolean(value?.demoEnabled),
    bpm: clamp(value?.bpm ?? 120, 40, 240),
    quantize: ['off','1/4','1/8','1/16'].includes(value?.quantize) ? value.quantize : 'off',
    gridDivision:['1/4','1/8','1/16'].includes(value?.gridDivision)?value.gridDivision:'1/16', pads, scenes,song:normaliseSong(value?.song),
    voice: normaliseVoice(value?.voice),video:normaliseVideoDirection(value?.video) };
}

export const midiFrequency = (note, tuning = 440) => clamp(tuning, 400, 480) * 2 ** ((clamp(note, 24, 108) - 69) / 12);
export const midiNoteName = note => {
  const pitch = Math.round(clamp(note, 24, 108));
  return `${['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][pitch % 12]}${Math.floor(pitch / 12) - 1}`;
};
export function snapMidiToScale(note, root = 0, scale = 'major') {
  const midi = Math.round(clamp(note, 24, 108));
  const tonic = Math.round(clamp(root, 0, 11));
  const intervals = MELODY_SCALES[scale] || MELODY_SCALES.major;
  const allowed = new Set(intervals.map(interval => (tonic + interval) % 12));
  let best = midi, distance = Infinity;
  for (let candidate = 24; candidate <= 108; candidate++) {
    if (!allowed.has(candidate % 12)) continue;
    const delta = Math.abs(candidate - midi);
    if (delta < distance || (delta === distance && candidate < best)) { best = candidate; distance = delta; }
  }
  return best;
}
export const melodyPositionLabel = step => {
  const position = Math.round(clamp(step, 0, MAX_MELODY_STEPS-1));
  return `Bar ${Math.floor(position / 16) + 1} · Beat ${Math.floor(position % 16 / 4) + 1} · 16th ${position % 4 + 1}`;
};

export function audioBufferToWav(rendered) {
  const sampleRate = Math.round(rendered.sampleRate), channels = rendered.numberOfChannels === 1 ? 1 : 2;
  const dataBytes = rendered.length * channels * 2;
  const bytes = new ArrayBuffer(44 + dataBytes), view = new DataView(bytes);
  const ascii = (offset, text) => [...text].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
  ascii(0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); ascii(8, 'WAVE'); ascii(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); ascii(36, 'data'); view.setUint32(40, dataBytes, true);
  const source = Array.from({length:channels},(_,channel)=>rendered.getChannelData(Math.min(channel,rendered.numberOfChannels-1)));
  for (let frame = 0; frame < rendered.length; frame++) for (let channel = 0; channel < channels; channel++) {
    const value = clamp(source[channel][frame], -1, 1), sample = Math.round(value < 0 ? value * 32768 : value * 32767);
    view.setInt16(44 + (frame * channels + channel) * 2, sample, true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

export function estimateSyllables(text) {
  const words = String(text || '').toLowerCase().match(/[a-z]+/g) || [];
  return words.reduce((total, word) => {
    if (word.length <= 3) return total + 1;
    const keepsEndingSyllable = /[^aeiouy]le$/.test(word) || /(?:s|x|z|c|g|ch|sh)es$/.test(word) || /(?:t|d)ed$/.test(word);
    const normalized = keepsEndingSyllable ? word : word.replace(/(?:e|ed|es)$/, '');
    const groups = normalized.match(/[aeiouy]+/g);
    return total + Math.max(1, groups?.length || 1);
  }, 0);
}

export function midiFile(notes, bpm = 120, tuning = 440) {
  const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  const vlq = value => { let n = Math.max(0, Math.round(value)), out = [n & 127]; while ((n >>= 7)) out.unshift((n & 127) | 128); return out; };
  const tempo = Math.round(60000000 / clamp(bpm, 40, 240));
  const multiTrack=notes.some(note=>note.track);
  const grouped=new Map();
  for (const note of notes.slice(0, MAX_MELODY_EXPORT_NOTES)) {
    const trackName=multiTrack?String(note.track||'Melody').slice(0,48):'';
    if(!grouped.has(trackName))grouped.set(trackName,[]);
    const events=grouped.get(trackName);
    const step=clamp(Math.round(note.step),0,MAX_MELODY_STEPS-1);
    const start = step * 120, end = start + Math.max(1, Math.round(clamp(note.duration, .125, MAX_MELODY_STEPS-step) * 120));
    const pitch = clamp(Math.round(note.midi), 24, 108);
    events.push([start, [0x90, pitch, clamp(Math.round(note.velocity??96),1,127)]], [end, [0x80, pitch, 0]]);
  }
  const chunks=[];
  const writeTrack=(name,events,tempoTrack=false,includeName=true)=>{
    if(includeName){const encodedName=Array.from(new TextEncoder().encode(name));events.unshift([0,[255,3,...vlq(encodedName.length),...encodedName]]);}
    if(tempoTrack)events.push([0,[255,81,3,tempo>>16&255,tempo>>8&255,tempo&255]]);
    // At a shared tick, release a note before retriggering the same pitch.
    const eventPriority=bytes=>bytes[0]===255?0:bytes[0]===0x80?1:2;
    events.sort((a,b)=>a[0]-b[0]||eventPriority(a[1])-eventPriority(b[1]));
    let previous=0;const track=[];
    for(const [tick,bytes] of events){track.push(...vlq(tick-previous),...bytes);previous=tick;}
    track.push(0,255,47,0);
    chunks.push(...[77,84,114,107],...u32(track.length),...track);
  };
  if(multiTrack){writeTrack('Tempo',[],true);for(const [name,events] of grouped)writeTrack(name,events);}
  else writeTrack('',grouped.get('')||[],true,false);
  const header = [...[77,84,104,100], ...u32(6), ...u16(multiTrack?1:0), ...u16(multiTrack?grouped.size+1:1), ...u16(480)];
  const body = chunks;
  return new Blob([new Uint8Array([...header, ...body])], { type: 'audio/midi' });
}
export function nextQuantizedTime(now, epoch, bpm, division) {
  if (division === 'off') return now;
  const divisor = Number(division.split('/')[1]) / 4;
  const unit = 60 / clamp(bpm, 40, 240) / divisor;
  return epoch + Math.max(0, Math.ceil((now - epoch) / unit - 1e-7)) * unit;
}
export function captureStepPosition(seconds,bpm,quantize='nearest',stride=1){
  const stepDuration=60/clamp(bpm,40,240)/4;
  const position=Math.max(0,Number(seconds)||0)/stepDuration;
  const base=Math.floor(position);
  if(quantize==='off')return {step:base%STEP_COUNT,offset:position-base};
  const division=Math.max(1,Math.min(STEP_COUNT,Math.round(Number(stride)||1)));
  return {step:(Math.round(position/division)*division)%STEP_COUNT,offset:0};
}
export function stepTriggerTime(stepTime,bpm,offset=0){
  return stepTime+clamp(offset,0,.9999)*(60/clamp(bpm,40,240)/4);
}
export function stepGateDuration(bpm,offset=0){
  return (60/clamp(bpm,40,240)/4)*(1-clamp(offset,0,.9999));
}
export function stepLoopGateDuration(steps,step,bpm,offset=0,initialStep=false){
  if(!Array.isArray(steps)||steps.length!==STEP_COUNT||!steps[step])return null;
  const stepDuration=60/clamp(bpm,40,240)/4;
  if(steps.every(Boolean))return initialStep?Infinity:null;
  if(!initialStep&&steps[(step+STEP_COUNT-1)%STEP_COUNT])return null;
  let count=0;
  while(count<STEP_COUNT&&steps[(step+count)%STEP_COUNT])count++;
  return Math.max(0,count-clamp(offset,0,.9999))*stepDuration;
}
export function nextBarTime(now,epoch,bpm){
  const bar=60/clamp(bpm,40,240)*4;
  return epoch+Math.max(1,Math.ceil((now-epoch)/bar-1e-9))*bar;
}
export function findRecorderMime(isSupported = type => MediaRecorder.isTypeSupported(type)) {
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(isSupported) || '';
}
export function findAudioRecorderMime(isSupported = type => MediaRecorder.isTypeSupported(type)) {
  return ['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(isSupported) || '';
}
export const extensionForMime = mime => mime.startsWith('video/mp4') ? 'mp4' : 'webm';
export const extensionForAudioMime = mime => mime.startsWith('audio/mp4') ? 'm4a' : mime.startsWith('audio/ogg') ? 'ogg' : 'webm';
export const supportedMediaFile = file => file && /^(video|audio|image)\//.test(file.type);

export function suggestActiveRegion(levels, duration) {
  if (!Array.isArray(levels) || !levels.length || !Number.isFinite(duration) || duration <= 0) return {start:0,end:Math.max(.05,duration||.05),detected:false};
  const timestamped=levels.every(sample=>sample&&typeof sample==='object'&&Number.isFinite(sample.time)&&Number.isFinite(sample.level));
  const samples=timestamped?[...levels].map(sample=>({time:clamp(sample.time,0,duration),level:Math.max(0,sample.level)})).sort((a,b)=>a.time-b.time):null;
  const values=timestamped?samples.map(sample=>sample.level):levels.map(level=>Number.isFinite(level)?Math.max(0,level):0);
  const sorted=[...values].sort((a,b)=>a-b);
  const floor=sorted[Math.floor((sorted.length-1)*.2)]||0;
  // Adapt to the quietest part of the take so low-gain speech can clear the
  // detector while sustained room noise still has to rise well above its floor.
  const gate=Math.max(.006,floor*2.5);
  const active=values.map((level,index)=>level>=gate?index:-1).filter(index=>index>=0);
  if(!active.length)return {start:0,end:duration,detected:false};
  if(timestamped){
    const intervals=samples.slice(1).map((sample,index)=>sample.time-samples[index].time).filter(interval=>interval>0);
    const sortedIntervals=intervals.sort((a,b)=>a-b);
    const sampleWindow=Math.min(.1,sortedIntervals[Math.floor(sortedIntervals.length/2)]||.05)/2;
    return {start:Math.max(0,samples[active[0]].time-sampleWindow-.08),end:Math.min(duration,samples[active.at(-1)].time+sampleWindow+.12),detected:true};
  }
  const frame=duration/levels.length;
  return {start:Math.max(0,active[0]*frame-.08),end:Math.min(duration,(active.at(-1)+1)*frame+.12),detected:true};
}
export const captureRegionStatus = detected => detected
  ? 'Sound detected. Suggested trim surrounds it; adjust, preview or keep.'
  : 'No clear sound detected. The full take is selected; adjust manually, preview or keep.';

export function cameraTakeTargetSeconds(target, bpm, maxSeconds=30) {
  const limit=Number.isFinite(Number(maxSeconds))&&Number(maxSeconds)>0?Number(maxSeconds):30;
  const bars=({ '1':1, '2':2, '4':4 })[String(target)];
  const tempo=Number(bpm);
  if(!bars||!Number.isFinite(tempo)||tempo<=0)return limit;
  return Math.min(limit,60/tempo*4*bars);
}
