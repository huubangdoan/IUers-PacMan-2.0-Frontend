import { validateMapDefinition } from '../contracts/MapDefinition';
import { CHAO_MAP } from './chaoMap';
import { FOG_MAP } from './fogMap';
import { CLASSIC_MAP } from './map1';
import { MIX_MAP } from './mixMap';

export const MAPS = Object.freeze({
  [CLASSIC_MAP.id]: validateMapDefinition(CLASSIC_MAP),
  [FOG_MAP.id]: FOG_MAP,
  [CHAO_MAP.id]: CHAO_MAP,
  [MIX_MAP.id]: MIX_MAP,
});

export function getMapDefinition(mapId) {
  const map = MAPS[mapId];
  if (!map) throw new Error(`Unknown map "${mapId}".`);
  return map;
}
