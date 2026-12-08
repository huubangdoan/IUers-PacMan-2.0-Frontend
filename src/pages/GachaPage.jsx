import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getSkinCatalog, getSkinInventory, rollGacha, selectOwnedSkin,
} from '../services/gachaApi';
import './GachaPage.css';

// Use the existing Pac-Man sprite assets; no duplicated images in this patch.
const spriteFiles = import.meta.glob('../assets/Gacha Skin/**/right/1.webp', {
  eager: true, query: '?url', import: 'default',
});
const spriteEntries = Object.entries(spriteFiles).map(([path, url]) => {
  const parts = path.split('/');
  return { category: parts.at(-4), folder: parts.at(-3), url };
});
const normalize = (value) => String(value ?? '')
  .toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/pac\s*man/g, '').replace(/[^a-z0-9]/g, '');
const rarityFromFolder = (folder) => folder?.replace(/\s*skin$/i, '').toLowerCase();
const imageFor = (skin) => {
  const name = normalize(skin.assetKey || skin.name || skin.skinName || skin.id);
  const rarity = normalize(skin.rarity);
  return spriteEntries.find((item) => normalize(item.folder) === name &&
    (!rarity || normalize(rarityFromFolder(item.category)) === rarity))?.url ||
    spriteEntries.find((item) => normalize(item.folder) === name)?.url || null;
};

// Catalog preview is cosmetic only. Do NOT use these values to roll or credit coins.
const previewCatalog = spriteEntries.map(({ folder, category }, index) => ({
  id: `preview-${index}`, name: folder, rarity: rarityFromFolder(category),
  assetKey: folder, previewOnly: true,
}));

function unwrapArray(payload, keys) {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) if (Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload?.data)) return payload.data;
  for (const key of keys) if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  return null;
}
function parseInventory(payload) {
  const data = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
  const raw = unwrapArray(data, ['skins', 'ownedSkins', 'inventory']);
  if (!data || !raw) throw new Error('Inventory response không đúng định dạng. Cần thống nhất API contract với Backend.');
  return {
    balance: data.balance ?? data.coinBalance ?? data.coins,
    selectedSkinId: data.selectedSkinId ?? data.selectedSkin?.id ?? null,
    ownedIds: new Set(raw.map((skin) => String(typeof skin === 'object'
      ? skin.skinId ?? skin.id ?? skin.skin?.id : skin)).filter((id) => id !== 'undefined')),
  };
}
function parseCatalog(payload) {
  const rows = unwrapArray(payload, ['skins', 'catalog', 'items']);
  if (!rows) throw new Error('Catalog response không đúng định dạng. Cần thống nhất API contract với Backend.');
  return rows;
}
function safeNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function randomKey() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `gacha-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function GachaPage({ setCurrentPage }) {
  const [catalog, setCatalog] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState(null);
  const pendingKey = useRef(null);
  const mounted = useRef(true);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    setBusy('refresh'); setError(''); setNotice('');
    try {
      const [cat, inv] = await Promise.all([getSkinCatalog(), getSkinInventory()]);
      const normalizedCatalog = parseCatalog(cat);
      const normalizedInventory = parseInventory(inv);
      if (!mounted.current) return;
      setCatalog(normalizedCatalog);
      setInventory(normalizedInventory);
      setLoaded(true);
      setNotice('Đã đồng bộ dữ liệu từ Backend.');
    } catch {
      if (!mounted.current) return;
      setLoaded(false);
      setError('Không thể tải dữ liệu Gacha từ Backend. Hãy thử làm mới sau.');
    } finally {
      if (mounted.current) setBusy('');
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => { mounted.current = false; };
  }, [refresh]);

  const displayCatalog = useMemo(() => loaded ? catalog : previewCatalog, [loaded, catalog]);
  const money = safeNumber(inventory?.balance);

  const handleRoll = async (count) => {
    if (!loaded || busy || !inventory) return;
    // Persist across retry of the *same* operation, including network errors.
    const key = pendingKey.current?.count === count ? pendingKey.current.key : randomKey();
    pendingKey.current = { count, key };
    setBusy(`roll-${count}`); setError(''); setNotice(''); setResult(null);
    try {
      const reply = await rollGacha(count, key);
      if (!mounted.current) return;
      const data = reply?.data ?? reply;
      // Treat server roll results as read-only: no client-side randomization.
      setResult(data);
      pendingKey.current = null;
      // Re-query authoritative state (works even if roll response fields vary).
      try {
        const fresh = await getSkinInventory();
        if (mounted.current) setInventory(parseInventory(fresh));
      } catch {
        if (mounted.current) setNotice('Roll thành công, nhưng chưa làm mới được ví; hãy chọn Refresh.');
      }
    } catch {
      if (mounted.current) {
        setError('Backend chưa xác nhận lượt quay. Thử lại cùng gói để dùng lại mã yêu cầu.');
      }
    } finally {
      if (mounted.current) setBusy('');
    }
  };

  const handleEquip = async (skinId) => {
    if (!loaded || busy) return;
    setBusy(`equip-${skinId}`); setError(''); setNotice('');
    try {
      await selectOwnedSkin(skinId);
      const fresh = await getSkinInventory();
      if (mounted.current) {
        setInventory(parseInventory(fresh));
        setNotice('Đã đồng bộ skin được chọn từ Backend.');
      }
    } catch {
      if (mounted.current) setError('Backend chưa xác nhận thay đổi skin. Hãy thử lại sau.');
    } finally {
      if (mounted.current) setBusy('');
    }
  };

  const results = result ? unwrapArray(result, ['results', 'rewards', 'skins', 'items']) : null;
  const feedback = error
    ? { kind: 'error', text: error }
    : !loaded
      ? {
        kind: 'offline',
        text: busy === 'refresh'
          ? 'Đang tải số dư và bộ sưu tập từ Backend…'
          : 'Backend chưa đồng bộ. Số dư, quyền sở hữu và giao dịch hiện chưa khả dụng.',
      }
      : notice
        ? { kind: 'notice', text: notice }
        : null;

  return (
    <section className="gacha-page">
      <div className="gacha-shell">
        <header className="gacha-header">
          <div>
            <p className="gacha-eyebrow">IUers&apos; PAC-MAN / COSMETICS</p>
            <h1>GACHA <span>&amp; SKINS</span></h1>
          </div>
          <div className="gacha-top-actions">
            <div className="gacha-wallet" aria-label="Coin balance">
              <span aria-hidden="true">🪙</span>
              <strong>{money === null ? '—' : money.toLocaleString('en-US')}</strong>
              <small>COINS</small>
            </div>
            <div className="gacha-header-buttons">
              <button
                type="button"
                className="gacha-ghost-btn"
                onClick={refresh}
                disabled={!!busy}
              >
                {busy === 'refresh' ? 'Đang tải…' : 'Làm mới'}
              </button>
              <button
                type="button"
                className="gacha-ghost-btn"
                onClick={() => setCurrentPage('game-menu')}
              >
                ← Back to Menu
              </button>
            </div>
          </div>
        </header>

        {feedback && (
          <div
            className={`gacha-feedback gacha-feedback--${feedback.kind}`}
            role={feedback.kind === 'error' ? 'alert' : 'status'}
          >
            {feedback.text}
          </div>
        )}

        <section className="gacha-feature" aria-labelledby="gacha-roll-title">
          <div className="gacha-feature-copy">
            <p className="gacha-eyebrow">SERVER-MANAGED</p>
            <h2 id="gacha-roll-title">Quay Gacha</h2>
            <p>Số dư và kết quả quay được xác nhận bởi Backend.</p>
          </div>
          <div className="gacha-roll-buttons">
            {[1, 10, 100].map((count) => {
              return (
                <button
                  type="button"
                  key={count}
                  disabled={!loaded || !!busy || money === null}
                  onClick={() => handleRoll(count)}
                >
                  <strong>{busy === `roll-${count}` ? 'Đang quay…' : `QUAY ×${count}`}</strong>
                </button>
              );
            })}
          </div>
          {result && (
            <div className="gacha-result" role="status">
              <h3>Kết quả từ Backend</h3>
              {results ? (
                results.length > 0 ? (
                  <ul>
                    {results.map((item, index) => {
                      const reward = item && typeof item === 'object' ? item : { name: item };
                      return (
                        <li key={reward.id ?? reward.skinId ?? index}>
                          {String(reward.name ?? reward.skinName ?? reward.skinId ?? reward.id ?? 'Skin')}
                          {reward.rarity ? ` — ${String(reward.rarity)}` : ''}
                          {reward.duplicate ? ' (trùng)' : ''}
                          {reward.refund ? ` · Hoàn ${String(reward.refund)} coin` : ''}
                        </li>
                      );
                    })}
                  </ul>
                ) : <p>Backend không trả về vật phẩm trong danh sách kết quả.</p>
              ) : <p>Backend đã phản hồi; không có danh sách vật phẩm để hiển thị.</p>}
            </div>
          )}
        </section>

        <div className="gacha-section-heading">
          <div>
            <p className="gacha-eyebrow">COSMETICS</p>
            <h2>Skin Collection</h2>
            <p>{loaded ? 'Skin ownership and selection from Backend.' : 'Local art preview; ownership is not available offline.'}</p>
          </div>
        </div>
        <div className="gacha-grid">
          {displayCatalog.map((skin, index) => {
            const owned = loaded && inventory?.ownedIds.has(String(skin.id));
            const selected = loaded && String(inventory?.selectedSkinId) === String(skin.id);
            const rarity = String(skin.rarity || 'skin').toLowerCase();
            const image = imageFor(skin);
            return (
              <article className={`gacha-skin-card rarity-${rarity}`} key={`${skin.id}-${index}`}>
                <div className="gacha-card-top">
                  <span className="gacha-rarity">{rarity}</span>
                  {selected && <span className="gacha-equipped">ĐANG DÙNG</span>}
                </div>
                <div className="gacha-sprite-wrap">
                  {image
                    ? <img src={image} alt="" />
                    : <span aria-hidden="true">◉</span>}
                </div>
                <h3>{skin.name || skin.skinName || String(skin.id)}</h3>
                <p className="gacha-card-caption">
                  {!loaded ? 'Ảnh xem trước' : owned ? 'Đã sở hữu' : 'Chưa sở hữu'}
                </p>
                {loaded && owned && (
                  <button
                    type="button"
                    disabled={selected || !!busy}
                    onClick={() => handleEquip(skin.id)}
                  >
                    {busy === `equip-${skin.id}` ? 'Đang chọn…' : selected ? 'Đang dùng' : 'Trang bị'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
        {loaded && displayCatalog.length === 0 && (
          <p className="gacha-empty">Backend chưa trả về skin nào trong catalog.</p>
        )}
      </div>
    </section>
  );
}
