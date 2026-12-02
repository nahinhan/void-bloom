// Void Bloom: screenshot states. ?shot=start|play|nova|end builds a fixed,
// lively scene from a seed, so the screenshots are the game's own code
// rendering a real moment, reproducible on any machine.
import { World } from './world.js';

export function shotFromQuery() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot');
}

export function buildShotWorld(shot) {
  if (shot === 'start') return World.shotScene('start');
  if (shot === 'play') return World.shotScene('play');
  if (shot === 'nova') return World.shotScene('nova');
  if (shot === 'end') return World.shotScene('end');
  return null;
}
