
import { getSkinSpriteMap } from './skinSprites';
import chauFallbackUrl from '../../assets/Aboutus/Chau.webp';

const files = import.meta.glob(
  [
    '../../assets/Default Skin/**/*.{png,jpg,jpeg,gif,webp}',
    '../../assets/Menu Graphics/{backGround1,gachmap1,gachmap2,gachmap3}.{png,jpg,jpeg,gif,webp}',
    '../../assets/Chao Tiles/*.{png,jpg,jpeg,gif,webp}',
  ],
  { eager: true, import: 'default' }
);

const skinFiles = import.meta.glob(
  '../../assets/Gacha Skin/**/*.{png,jpg,jpeg,gif,webp}',
  { eager: true, import: 'default' }
);

const imageCache = new Map();

function load(src) {
  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Cannot load sprite: ${src}`));
    };

    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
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

  let skinEntries = Object.entries(skinSpriteMap);

  const normalizedSkinId = String(selectedSkinId ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (
    skinEntries.length === 0 &&
    (normalizedSkinId === 'chau' || normalizedSkinId === 'phuongchau')
  ) {
    skinEntries = ['up', 'down', 'left', 'right'].flatMap((dir) =>
      [1, 2, 3].map((frame) => [`${dir}/${frame}.webp`, chauFallbackUrl])
    );
  }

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
