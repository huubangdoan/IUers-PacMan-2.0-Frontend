import appleUrl from '../assets/Default Skin/other/apple.webp';
import chilliUrl from '../assets/New Fruit/chilli.webp';
import watermelonUrl from '../assets/New Fruit/watermelon.webp';

const urls = {
  'fruit/apple.webp': appleUrl,
  'fruit/chilli.webp': chilliUrl,
  'fruit/watermelon.webp': watermelonUrl,
};

export async function loadFruitSprites() {
  const entries = await Promise.all(Object.entries(urls).map(([key, url]) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve([key, image]);
    image.onerror = () => { console.warn('Cannot load fruit sprite:', key); resolve([key, null]); };
    image.src = url;
  })));
  return Object.fromEntries(entries.filter(([, image]) => image));
}
