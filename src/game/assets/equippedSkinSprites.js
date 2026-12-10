
import {
  getSkinCatalog,
  getSkinInventory,
} from '../../services/gachaApi';

// Tìm ảnh skin trong thư mục Gacha Skin.
const skinFiles = import.meta.glob(
  '../../assets/Gacha Skin/**/*.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

const DIRECTIONS = new Set([
  'up',
  'down',
  'left',
  'right',
]);

function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/pac\s*man/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function unwrapArray(payload, keys) {
  if (Array.isArray(payload)) return payload;

  const data = payload?.data ?? payload;

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(
      new Error(`Không tải được sprite: ${url}`)
    );

    image.src = url;
  });
}

export async function loadEquippedSkinSprites() {
  // Không có token thì sử dụng skin mặc định.
  if (!localStorage.getItem('token')) {
    return null;
  }

  // Inventory và catalog là nguồn dữ liệu Backend.
  const [inventoryReply, catalogReply] = await Promise.all([
    getSkinInventory(),
    getSkinCatalog(),
  ]);

  const inventory = inventoryReply?.data ?? inventoryReply;

  const selectedSkinId =
    inventory?.selectedSkinId ??
    inventory?.selectedSkin?.id ??
    null;

  if (selectedSkinId === null || selectedSkinId === undefined) {
    return null;
  }

  const catalog = unwrapArray(catalogReply, [
    'skins',
    'catalog',
    'items',
  ]);

  const selectedSkin = catalog.find(
    (skin) => String(skin.id) === String(selectedSkinId)
  );

  if (!selectedSkin) {
    console.warn(
      'Không tìm thấy skin đang trang bị trong catalog:',
      selectedSkinId
    );
    return null;
  }

  const possibleNames = [
    selectedSkin.assetKey,
    selectedSkin.name,
    selectedSkin.skinName,
  ]
    .map(normalize)
    .filter(Boolean);

  // Nhóm các URL theo thư mục skin.
  const matchingFiles = Object.entries(skinFiles).filter(
    ([path]) => {
      const parts = path.split('/');
      const skinFolder = parts.at(-3);
      const direction = parts.at(-2);
      const filename = parts.at(-1);

      return (
        DIRECTIONS.has(direction) &&
        /^[123]\.webp$/i.test(filename) &&
        possibleNames.includes(normalize(skinFolder))
      );
    }
  );

  if (matchingFiles.length === 0) {
    console.warn(
      'Không tìm thấy ảnh cho skin:',
      selectedSkin.name
    );
    return null;
  }

  const sprites = {};

  const loaded = await Promise.allSettled(
    matchingFiles.map(async ([path, url]) => {
      const parts = path.split('/');
      const direction = parts.at(-2);
      const filename = parts.at(-1);

      const image = await loadImage(url);

      return {
        key: `${direction}/${filename}`,
        image,
      };
    })
  );

  for (const entry of loaded) {
    if (entry.status === 'fulfilled') {
      sprites[entry.value.key] = entry.value.image;
    }
  }

  return Object.keys(sprites).length > 0
    ? sprites
    : null;
}
