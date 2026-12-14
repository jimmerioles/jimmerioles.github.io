import { makeRunnerFrame, makeWordFrame, makeWorkFrame } from './textures.js';
import { projects, studies } from './projects.js';

const FRAME_COUNT = 24;

export function createReels() {
  const runner = {
    id: 'runner',
    name: 'The Runner',
    meta: '24 frames / motion study',
    frames: [],
    card: studies.runner,
  };

  for (let i = 0; i < FRAME_COUNT; i += 1) {
    runner.frames.push(makeRunnerFrame(i, FRAME_COUNT));
  }

  const work = {
    id: 'work',
    name: 'The Work',
    meta: '24 frames / selected work',
    frames: [],
    cardFor: (frame) => projects[frame % projects.length],
  };

  for (let i = 0; i < FRAME_COUNT; i += 1) {
    const project = projects[i % projects.length];
    const variant = Math.floor(i / projects.length);
    work.frames.push(makeWorkFrame(i, FRAME_COUNT, project, variant));
  }

  const word = {
    id: 'word',
    name: 'The Word',
    meta: '24 frames / type in motion',
    frames: [],
    card: studies.word,
  };

  for (let i = 0; i < FRAME_COUNT; i += 1) {
    word.frames.push(makeWordFrame(i, FRAME_COUNT));
  }

  return [runner, work, word];
}
