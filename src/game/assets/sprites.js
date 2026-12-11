import { getSkinSpriteMap } from '../skinSprites';

const files = import.meta.glob(
  [
    '../../assets/Default Skin/**/*.{png,jpg,jpeg,gif,webp}',
    '../../assets/Menu Graphics/*.{png,jpg,jpeg,gif,webp}',
    '../../assets/Chao Tiles/*.{png,jpg,jpeg,gif,webp}',
  ],
  { eager: true, import: 'default' }
);
const skinFiles = import.meta.glob(
  '../../assets/Gacha Skin/**/*.{png,jpg,jpeg,gif,webp}',
  { eager: true, import: 'default' }
);

export function hasSkinSpritePack(skinId) {
  return Object.keys(getSkinSpriteMap(skinFiles, skinId)).length > 0;
}

function load(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function loadSprites(selectedSkinId = null) {
  const sprites = {};
  const entries = [
    ...Object.entries(files).map(([path, url]) => [path.split('/').slice(-2).join('/'), url]),
    ...Object.entries(getSkinSpriteMap(skinFiles, selectedSkinId)),
  ];

  await Promise.all(
    entries.map(async ([key, url]) => {
      sprites[key] = await load(url);
    })
  );
  return sprites;
}
