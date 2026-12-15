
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
  return Object.keys(
    getSkinSpriteMap(skinFiles, skinId)
  ).length > 0;
}

function load(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error(`Cannot load sprite: ${src}`));

    img.src = src;
  });
}

async function loadSpriteEntries(entries) {
  const loaded = await Promise.all(
    entries.map(async ([key, url]) => {
      const image = await load(url);
      return [key, image];
    })
  );

  return Object.fromEntries(loaded);
}

export async function loadSprites(selectedSkinId = null) {
  // 1. Tải toàn bộ sprite mặc định.
  const defaultEntries = Object.entries(files).map(
    ([path, url]) => [
      path.split('/').slice(-2).join('/'),
      url,
    ]
  );

  const defaultSprites = await loadSpriteEntries(
    defaultEntries
  );

  // 2. Lấy sprite của skin người chơi đã chọn.
  const skinSpriteMap = getSkinSpriteMap(
    skinFiles,
    selectedSkinId
  );

  const skinEntries = Object.entries(skinSpriteMap);

  // Không chọn skin hoặc không có bộ ảnh:
  // sử dụng sprite mặc định.
  if (skinEntries.length === 0) {
    return defaultSprites;
  }

  // 3. Tải sprite skin riêng biệt.
  const selectedSkinSprites = await loadSpriteEntries(
    skinEntries
  );

  // 4. Luôn ưu tiên skin đã chọn.
  // Skin được ghi đè SAU sprite mặc định.
  return {
    ...defaultSprites,
    ...selectedSkinSprites,
  };
}
