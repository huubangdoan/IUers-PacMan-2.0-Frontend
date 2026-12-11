import appleUrl from '../assets/Default Skin/other/apple.webp';
import chilliUrl from '../assets/New Fruit/chilli.webp';
import watermelonUrl from '../assets/New Fruit/watermelon.webp';
import durianUrl from '../assets/New Fruit/Durian.webp';
import kiwiUrl from '../assets/New Fruit/Kiwi.webp';
import dragonFruitUrl from '../assets/New Fruit/DragonFruit.webp';

export const FRUIT_SPRITE_URLS = Object.freeze({
  'fruit/apple.webp': appleUrl,
  'fruit/chilli.webp': chilliUrl,
  'fruit/watermelon.webp': watermelonUrl,
  'fruit/durian.webp': durianUrl,
  'fruit/kiwi.webp': kiwiUrl,
  'fruit/dragonfruit.webp': dragonFruitUrl,
});

export async function loadFruitSprites() {
  const entries = await Promise.all(Object.entries(FRUIT_SPRITE_URLS).map(([key, url]) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve([key, image]);
    image.onerror = () => { console.warn('Cannot load fruit sprite:', key); resolve([key, null]); };
    image.src = url;
  })));
  return Object.fromEntries(entries.filter(([, image]) => image));
}
