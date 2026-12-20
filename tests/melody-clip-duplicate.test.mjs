import test from 'node:test';
import assert from 'node:assert/strict';
import { duplicateMelodyClip, MAX_MELODY_CLIPS, melodyClipEvents } from '../site/core.js';

const source = { id:'source', name:'Bass phrase', startStep:32, patternBars:2,
  repeatEnabled:true, repeatEveryBars:8, repeatPhaseBars:1, placementEndBar:24,
  notes:[{midi:36,step:0,duration:4,velocity:90,word:'',layer:'lead'}] };

test('duplicates placement and playback independently without mutating source', () => {
  const clips=[source], copy=duplicateMelodyClip(clips,'source','copy');
  assert.equal(copy.name,'Bass phrase copy');
  assert.deepEqual(melodyClipEvents(copy,32),melodyClipEvents(source,32));
  copy.notes[0].midi=48;
  copy.startStep=64;
  assert.equal(source.notes[0].midi,36);
  assert.equal(source.startStep,32);
  assert.equal(clips.length,1);
});

test('rejects missing, duplicate, invalid or over-capacity IDs', () => {
  assert.equal(duplicateMelodyClip([source],'missing','copy'),null);
  assert.equal(duplicateMelodyClip([source],'source','source'),null);
  assert.equal(duplicateMelodyClip([source],'source','../bad'),null);
  const full=Array.from({length:MAX_MELODY_CLIPS},(_,i)=>({...source,id:'clip-'+i}));
  assert.equal(duplicateMelodyClip(full,'clip-0','copy'),null);
});

test('keeps copied names within the persisted length limit', () => {
  const copy=duplicateMelodyClip([{...source,name:'x'.repeat(48)}],'source','copy');
  assert.equal(copy.name.length,48);
  assert.ok(copy.name.endsWith(' copy'));
});
