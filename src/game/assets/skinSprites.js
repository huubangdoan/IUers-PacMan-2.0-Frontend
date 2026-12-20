const SKIN_RARITY = {
  black: 'common',
  blue: 'common',
  green: 'common',
  grey: 'common',
  orange: 'common',
  pink: 'common',
  purple: 'common',
  red: 'common',
  white: 'common',
  bang: 'common',
  chau: 'common',
  fire: 'rare',
  ice: 'rare',
  devil: 'rare',
  lgbt: 'rare',
  basketball: 'rare',
  volleyball: 'rare',
  tennis: 'rare',
  panda: 'rare',
  'polar-bear': 'rare',
  'brown-bear': 'rare',
  koala: 'rare',
  lime: 'rare',
  saiyan: 'rare',
  samurai: 'rare',
  ghost: 'rare',
  thanos: 'epic',
  batman: 'epic',
  'iron-man': 'epic',
  joker: 'epic',
};

const SKIN_FOLDER = {
  bang: 'huu bang',
  huubang: 'huu bang',
  'brown-bear': 'brown',
  brownbear: 'brown',
  'polar-bear': 'polar',
  polarbear: 'polar',
  phuongchau: 'chau',
};

const normalize = (value) => String(value ?? '')
  .toLowerCase()
  .replace(/pac\s*man/g, '')
  .replace(/[^a-z0-9]/g, '');

const NORMALIZED_SKIN_RARITY = Object.fromEntries(
  Object.entries(SKIN_RARITY).map(([key, rarity]) => [normalize(key), rarity]),
);

export function getSkinSpriteMap(files, skinId) {
  const id = String(skinId ?? '').toLowerCase();
  const normalizedId = normalize(id);
  const rarity = SKIN_RARITY[id] ?? NORMALIZED_SKIN_RARITY[normalizedId];
  if (!rarity) return {};

  const folder = normalize(SKIN_FOLDER[id] ?? SKIN_FOLDER[normalizedId] ?? id);
  const sprites = {};

  Object.entries(files).forEach(([path, url]) => {
    const parts = path.split('/');
    const root = parts.lastIndexOf('Gacha Skin');
    if (root < 0 || parts.length <= root + 4) return;

    const [category, assetFolder, direction, filename] = parts.slice(root + 1);
    if (normalize(category.replace(/\s*skin$/i, '')) !== rarity) return;
    if (normalize(assetFolder) !== folder) return;

    const facing = direction.toLowerCase();
    if (!['up', 'down', 'left', 'right'].includes(facing)) return;

    const ordinaryFrame = filename.match(/(?:^|\s)([123])\.webp$/i)?.[1];
    const ghostFrame = filename.match(/^ghost-(?:up|down|left|right)([12])\.png\.webp$/i)?.[1];
    const frame = ordinaryFrame ?? ghostFrame;
    if (frame) sprites[`${facing}/${frame}.webp`] = url;
  });

  ['up', 'down', 'left', 'right'].forEach((direction) => {
    const frameTwo = sprites[`${direction}/2.webp`];
    if (frameTwo && !sprites[`${direction}/3.webp`]) {
      sprites[`${direction}/3.webp`] = frameTwo;
    }
  });

  return sprites;
}
