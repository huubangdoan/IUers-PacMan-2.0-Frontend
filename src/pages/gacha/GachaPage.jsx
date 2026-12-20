
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getSkinCatalog,
  getSkinInventory,
  rollGacha,
  selectOwnedSkin,
} from '../../services/gachaApi';
import { cyclePreviewIndex } from './gachaPreviewData';
import UiverseButton from '../../components/common/UiverseButton';
import backImg from '../../assets/Menu Graphics/back.webp';
import mySkinsImg from '../../assets/Menu Graphics/myskins.webp';
import chauImg from '../../assets/Aboutus/Chau.webp';
import roll1Img from '../../assets/Menu Graphics/roll1.webp';
import rolls10Img from '../../assets/Menu Graphics/rolls10.webp';
import rolls100Img from '../../assets/Menu Graphics/rolls100.webp';

import './GachaPage.css';

// Dùng ảnh skin đã có trong dự án.
const spriteFiles = {
  ...import.meta.glob('../../assets/Gacha Skin/**/right/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  ...import.meta.glob('../../assets/Gacha Skin/**/Right/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
};

const spriteEntries = Array.from(
  Object.entries(spriteFiles)
    .sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
    .reduce((map, [path, url]) => {
      const parts = path.split('/');
      const entry = {
        category: parts.at(-4),
        folder: parts.at(-3),
        url,
      };
      const key = `${entry.category.toLowerCase()}/${entry.folder.toLowerCase()}`;
      if (!map.has(key)) map.set(key, entry);
      return map;
    }, new Map())
    .values()
);

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/pac\s*man/g, '')
    .replace(/[^a-z0-9]/g, '');

const rarityFromFolder = (folder) =>
  folder?.replace(/\s*skin$/i, '').toLowerCase();

const SKIN_ALIASES = {
  bang: 'huubang',
  brownbear: 'brown',
  polarbear: 'polar',
};

function imageFor(skin) {
  if (!skin || typeof skin !== 'object') return null;

  const rarity = normalize(skin.rarity ?? skin.skin?.rarity);

  const candidates = [
    skin.assetKey,
    skin.skin?.assetKey,
    skin.name,
    skin.skinName,
    skin.skin?.name,
    skin.id,
    skin.skinId,
  ]
    .map(normalize)
    .filter(Boolean)
    .flatMap((name) =>
      SKIN_ALIASES[name] ? [name, SKIN_ALIASES[name]] : [name]
    );

  for (const name of candidates) {
    const match = spriteEntries.find(
      (item) =>
        normalize(item.folder) === name &&
        (!rarity ||
          normalize(rarityFromFolder(item.category)) === rarity)
    );

    if (match) return match.url;
  }

  for (const name of candidates) {
    const match = spriteEntries.find(
      (item) => normalize(item.folder) === name
    );

    if (match) return match.url;
  }

  if (candidates.includes('chau') || candidates.includes('phuongchau')) {
    return chauImg;
  }

  return null;
}

const previewCatalog = spriteEntries.map(
  ({ folder, category }, index) => ({
    id: `preview-${index}`,
    name: folder,
    rarity: rarityFromFolder(category),
    assetKey: folder,
    previewOnly: true,
  })
);

const EPIC_PREVIEW_ORDER = [
  'thanos',
  'batman',
  'ironman',
  'joker',
];

const epicPreviewCatalog = previewCatalog
  .filter((skin) => skin.rarity === 'epic')
  .sort(
    (a, b) =>
      EPIC_PREVIEW_ORDER.indexOf(normalize(a.assetKey)) -
      EPIC_PREVIEW_ORDER.indexOf(normalize(b.assetKey))
  );

function unwrapArray(payload, keys) {
  if (Array.isArray(payload)) return payload;

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }

  if (Array.isArray(payload?.data)) return payload.data;

  for (const key of keys) {
    if (Array.isArray(payload?.data?.[key])) {
      return payload.data[key];
    }
  }

  return null;
}

function parseInventory(payload) {
  const data =
    payload?.data && !Array.isArray(payload.data)
      ? payload.data
      : payload;

  const raw = unwrapArray(data, [
    'skins',
    'ownedSkins',
    'inventory',
  ]);

  if (!data || !raw) {
    throw new Error(
      'Inventory response không đúng định dạng. Cần thống nhất API contract với Backend.'
    );
  }

  return {
    balance: data.balance ?? data.coinBalance ?? data.coins,
    selectedSkinId:
      data.selectedSkinId ?? data.selectedSkin?.id ?? null,
    ownedIds: new Set(
      raw
        .map((skin) =>
          String(
            typeof skin === 'object'
              ? skin.skinId ?? skin.id ?? skin.skin?.id
              : skin
          )
        )
        .filter((id) => id !== 'undefined')
    ),
  };
}

function parseCatalog(payload) {
  const rows = unwrapArray(payload, [
    'skins',
    'catalog',
    'items',
  ]);

  if (!rows) {
    throw new Error('Catalog response không đúng định dạng.');
  }

  return rows;
}

function safeNumber(value) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function randomKey() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `gacha-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function rewardsFrom(result) {
  if (!result) return [];

  const list = unwrapArray(result, [
    'results',
    'rewards',
    'skins',
    'items',
  ]);

  if (list) return list;

  if (
    result.skin ||
    result.skinId ||
    result.skinName ||
    result.assetKey ||
    result.rarity ||
    result.reward
  ) {
    return [result.reward ?? result];
  }

  return [];
}

function rewardSkin(reward) {
  if (!reward || typeof reward !== 'object') {
    return {
      name: String(reward ?? 'Skin'),
    };
  }

  const nested =
    reward.skin && typeof reward.skin === 'object'
      ? reward.skin
      : {};

  return {
    ...nested,
    ...reward,
    name:
      reward.name ??
      reward.skinName ??
      nested.name ??
      nested.skinName ??
      'Skin',
    assetKey: reward.assetKey ?? nested.assetKey,
    rarity: reward.rarity ?? nested.rarity,
  };
}

const COST_PER_ROLL = 1600;

const ROLL_OPTIONS = [
  { count: 1, img: roll1Img, label: '1 ROLL' },
  { count: 10, img: rolls10Img, label: '10 ROLLS' },
  { count: 100, img: rolls100Img, label: '100 ROLLS' },
];

export default function GachaPage({
  setCurrentPage,
  initialView = 'roll',
  onSkinSelected,
}) {
  const [catalog, setCatalog] = useState([]);
  const [inventory, setInventory] = useState(null);

  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [result, setResult] = useState(null);
  const [view, setView] = useState(initialView);
  const [loaded, setLoaded] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [skinFilter, setSkinFilter] = useState('all');
  const [insufficientPoints, setInsufficientPoints] = useState('');

  const pendingKey = useRef(null);
  const mounted = useRef(false);

  // Đồng bộ catalog và inventory từ Backend.
  const refresh = useCallback(async () => {
    setBusy('refresh');
    setError('');

    try {
      const [cat, inv] = await Promise.all([
        getSkinCatalog(),
        getSkinInventory(),
      ]);

      const normalizedCatalog = parseCatalog(cat);
      const normalizedInventory = parseInventory(inv);

      if (!mounted.current) return;

      setCatalog(normalizedCatalog);
      setInventory(normalizedInventory);
      setLoaded(true);
      setNotice('Dữ liệu đã đồng bộ với Backend.');
    } catch {
      if (!mounted.current) return;

      setLoaded(false);
      setError(
        'Không tải được catalog hoặc inventory từ Backend. Hãy thử làm mới.'
      );
    } finally {
      if (mounted.current) {
        setBusy('');
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();

    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  const displayCatalog = useMemo(
    () => (loaded ? catalog : previewCatalog),
    [loaded, catalog]
  );

  const ownedCount = useMemo(
    () => (loaded ? displayCatalog.filter((skin) => inventory?.ownedIds.has(String(skin.id))).length : 0),
    [loaded, displayCatalog, inventory]
  );

  const filteredCatalog = useMemo(() => {
    if (skinFilter === 'all') return displayCatalog;
    if (skinFilter === 'owned') {
      return loaded ? displayCatalog.filter((skin) => inventory?.ownedIds.has(String(skin.id))) : [];
    }
    return displayCatalog.filter((skin) => String(skin.rarity || '').toLowerCase() === skinFilter);
  }, [displayCatalog, skinFilter, loaded, inventory]);

  const money = safeNumber(inventory?.balance);
  const activeEpicPreview = epicPreviewCatalog[previewIndex];

  const rewards = useMemo(
    () => rewardsFrom(result),
    [result]
  );

  const totalRefund = safeNumber(
    result?.refund ?? result?.data?.refund
  );

  // Quay Gacha: kết quả do Backend quyết định.
  const handleRoll = async (count) => {
    if (busy) return;

    setInsufficientPoints('');

    if (!loaded || !inventory || money === null) {
      setInsufficientPoints(
        'Chưa tải được số dư. Vui lòng thử lại sau.'
      );
      return;
    }

    const requiredPoints = count * COST_PER_ROLL;

    if (money < requiredPoints) {
      setInsufficientPoints(
        `Không đủ điểm để quay ${count} lần! ` +
        `Cần ${requiredPoints.toLocaleString('vi-VN')} pts, ` +
        `hiện có ${money.toLocaleString('vi-VN')} pts.`
      );
      return;
    }

    const key =
      pendingKey.current?.count === count
        ? pendingKey.current.key
        : randomKey();

    pendingKey.current = { count, key };

    setBusy(`roll-${count}`);
    setError('');
    setNotice('');

    try {
      const reply = await rollGacha(count, key);

      if (!mounted.current) return;

      setResult(reply?.data ?? reply);
      setView('result');
      pendingKey.current = null;

      try {
        const fresh = await getSkinInventory();

        if (mounted.current) {
          setInventory(parseInventory(fresh));
        }
      } catch {
        if (mounted.current) {
          setNotice(
            'Quay thành công, nhưng chưa cập nhật được số dư. Hãy nhấn Làm mới.'
          );
        }
      }
    } catch {
      if (mounted.current) {
        setError(
          'Backend chưa xác nhận lượt quay. Thử lại cùng gói để sử dụng lại mã yêu cầu.'
        );
      }
    } finally {
      if (mounted.current) {
        setBusy('');
      }
    }
  };

  // Trang bị skin đã sở hữu.
  const handleEquip = async (skinId) => {
    if (!loaded || busy) return;

    setBusy(`equip-${skinId}`);
    setError('');
    setNotice('');

    try {
      await selectOwnedSkin(skinId);

      const fresh = await getSkinInventory();

      if (mounted.current) {
        const nextInventory = parseInventory(fresh);
        setInventory(nextInventory);
        onSkinSelected?.(nextInventory.selectedSkinId);
        setNotice('Đã trang bị skin và đồng bộ Backend.');
      }
    } catch {
      if (mounted.current) {
        setError(
          'Backend chưa xác nhận thay đổi skin. Vui lòng thử lại.'
        );
      }
    } finally {
      if (mounted.current) {
        setBusy('');
      }
    }
  };

  // BACK ở màn chính về Game Menu.
  // BACK ở Result / My Skins về Gacha.
  const handleBack = () => {
    if (view === 'skins' && initialView === 'skins') {
      setCurrentPage('game-menu');
      return;
    }

    if (view !== 'roll') {
      setError('');
      setView('roll');
      return;
    }

    setCurrentPage('game-menu');
  };

  return (
    <>
      <section
        className={`gacha-page${
          view === 'skins' ? ' gacha-page--skins' : ''
        }`}
        aria-label={view === 'skins' ? 'My Skins' : 'Gacha'}
      >
        <div className="gacha-shell">

          {/* TOP ACTIONS */}
          <div className="gacha-toolbar">
            <button
              type="button"
              className="gacha-image-btn gacha-back"
              onClick={handleBack}
              aria-label={
                view === 'roll'
                  ? 'Back to Game Menu'
                  : 'Back to Gacha'
              }
            >
              <img src={backImg} alt="" />
            </button>

            {view !== 'skins' && (
              <button
                type="button"
                className="gacha-image-btn gacha-my-skins"
                onClick={() => {
                  setError('');
                  setView('skins');
                }}
                aria-label="My Skins"
              >
                <img src={mySkinsImg} alt="" />
              </button>
            )}
          </div>

          {/* MAIN GACHA SCREEN */}
          {view === 'roll' && (
            <main className="gacha-stage gacha-stage--roll">
              <div className="gacha-roll-layout">
                <h1 className="gacha-title">GACHA</h1>

                <div className="gacha-info-panel">
                  <div className="gacha-balance-label">
                    TOTAL ENERGY
                  </div>

                  <div className="gacha-balance-value">
                    {money === null
                      ? '—'
                      : money.toLocaleString('en-US')}{' '}
                    <span>pts</span>
                  </div>

                  <div className="gacha-cost-info">
                    <p>Cost: 1.600 pts/Roll</p>
                    <p>Refund: +800 pts</p>
                  </div>

                  <div className="gacha-roll-buttons">
                    {ROLL_OPTIONS.map(({ count, img, label }) => (
                      <button
                        type="button"
                        key={count}
                        className="gacha-image-btn gacha-roll-btn"
                        onClick={() => handleRoll(count)}
                        disabled={!!busy}
                        aria-label={label}
                      >
                        <img src={img} alt="" />
                        {busy === `roll-${count}` && (
                          <span className="gacha-busy-label">
                            ĐANG QUAY…
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <aside
                className="gacha-epic-preview"
                aria-label="Epic skin slideshow"
              >
                {activeEpicPreview ? (
                  <div
                    className="gacha-epic-preview__card"
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`Slide ${previewIndex + 1} of ${epicPreviewCatalog.length}`}
                    aria-live="polite"
                  >
                    <div className="gacha-epic-preview__header">
                      <span className="gacha-epic-preview__badge">EPIC SKIN</span>
                      <span className="gacha-epic-preview__counter">
                        {previewIndex + 1} / {epicPreviewCatalog.length}
                      </span>
                    </div>

                    <div className="gacha-epic-preview__slide">
                      <button
                        type="button"
                        className="gacha-epic-preview__arrow gacha-epic-preview__arrow--previous"
                        aria-label="Previous epic skin"
                        disabled={epicPreviewCatalog.length < 2}
                        onClick={() =>
                          setPreviewIndex((index) =>
                            cyclePreviewIndex(
                              index,
                              -1,
                              epicPreviewCatalog.length
                            )
                          )
                        }
                      >
                        <span aria-hidden="true">‹</span>
                      </button>

                      <img
                        key={activeEpicPreview.id}
                        className="gacha-epic-preview__image"
                        src={imageFor(activeEpicPreview)}
                        alt={`${activeEpicPreview.name.replace(/\s*PacMan$/i, '')} skin`}
                      />

                      <button
                        type="button"
                        className="gacha-epic-preview__arrow gacha-epic-preview__arrow--next"
                        aria-label="Next epic skin"
                        disabled={epicPreviewCatalog.length < 2}
                        onClick={() =>
                          setPreviewIndex((index) =>
                            cyclePreviewIndex(
                              index,
                              1,
                              epicPreviewCatalog.length
                            )
                          )
                        }
                      >
                        <span aria-hidden="true">›</span>
                      </button>
                    </div>

                    <h2 className="gacha-epic-preview__name">
                      {activeEpicPreview.name.replace(/\s*PacMan$/i, '')}
                    </h2>

                    {epicPreviewCatalog.length > 1 && (
                      <div className="gacha-epic-preview__dots" aria-hidden="true">
                        {epicPreviewCatalog.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            tabIndex={-1}
                            className={`gacha-epic-preview__dot${idx === previewIndex ? ' is-active' : ''}`}
                            onClick={() => setPreviewIndex(idx)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p role="status">
                    Epic previews are unavailable.
                  </p>
                )}
              </aside>
            </main>
          )}

          {/* GACHA RESULT SCREEN */}
          {view === 'result' && (
            <main className="gacha-stage gacha-stage--result">
              <h1 className="gacha-title">GACHA RESULT</h1>

              {rewards.length > 0 ? (
                <div className="gacha-results-grid">
                  {rewards.map((reward, index) => {
                    const skin = rewardSkin(reward);
                    const image = imageFor(skin);

                    const duplicate = Boolean(
                      reward?.duplicate ?? reward?.isDuplicate
                    );

                    const name = String(
                      skin.name ||
                      skin.skinId ||
                      skin.id ||
                      'Skin'
                    );

                    const rarity = String(
                      skin.rarity || 'Unknown'
                    );

                    return (
                      <article
                        className={`gacha-result-card rarity-${rarity.toLowerCase()}`}
                        key={`${skin.id ?? skin.skinId ?? name}-${index}`}
                      >
                        <div className="gacha-result-sprite">
                          {image ? (
                            <img src={image} alt={name} />
                          ) : (
                            <span aria-hidden="true">?</span>
                          )}
                        </div>

                        <h2>{name}</h2>

                        <p className="gacha-result-rarity">
                          {rarity.toUpperCase()}
                        </p>

                        {duplicate && (
                          <p className="gacha-duplicate">
                            DUPLICATED
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="gacha-result-card gacha-result-fallback">
                  <h2>Backend đã phản hồi lượt quay</h2>
                  <p>
                    Không tìm thấy danh sách skin theo định dạng
                    hiện đang hỗ trợ. Cần kiểm tra response API.
                  </p>
                </div>
              )}

              {totalRefund !== null && totalRefund > 0 && (
                <p className="gacha-duplicate">
                  Total refund: +
                  {totalRefund.toLocaleString('en-US')} pts
                </p>
              )}

              <UiverseButton
                type="button"
                className="gacha-text-button"
                onClick={() => setView('roll')}
              >
                ROLL AGAIN
              </UiverseButton>
            </main>
          )}

          {/* MY SKINS SCREEN */}
          {view === 'skins' && (
            <main className="gacha-stage gacha-stage--skins">
              <div className="gacha-skins-header">
                <h1 className="gacha-title">MY SKINS</h1>
                {loaded && (
                  <p className="gacha-skins-summary">
                    Đã sở hữu: <strong>{ownedCount}</strong> / {displayCatalog.length}
                  </p>
                )}
              </div>

              <div className="gacha-skins-filters" role="tablist" aria-label="Lọc skin">
                {[
                  { id: 'all', label: 'Tất cả' },
                  ...(loaded ? [{ id: 'owned', label: `Đã sở hữu (${ownedCount})` }] : []),
                  { id: 'common', label: 'Common' },
                  { id: 'rare', label: 'Rare' },
                  { id: 'epic', label: 'Epic' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={skinFilter === tab.id}
                    className={`gacha-filter-pill${skinFilter === tab.id ? ' is-active' : ''}`}
                    onClick={() => setSkinFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="gacha-grid">
                {filteredCatalog.map((skin, index) => {
                  const owned =
                    loaded &&
                    inventory?.ownedIds.has(String(skin.id));

                  const selected =
                    loaded &&
                    String(inventory?.selectedSkinId) ===
                      String(skin.id);

                  const locked = loaded && !owned;
                  const image = imageFor(skin);

                  const rarity = String(
                    skin.rarity || 'skin'
                  ).toLowerCase();

                  return (
                    <article
                      className={`gacha-skin-card rarity-${rarity}${selected ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`}
                      key={`${skin.id}-${index}`}
                    >
                      <div className="gacha-card-top">
                        <span className="gacha-rarity">
                          {rarity}
                        </span>

                        {selected ? (
                          <span className="gacha-equipped">
                            ĐANG DÙNG
                          </span>
                        ) : owned ? (
                          <span className="gacha-owned-badge">
                            SỞ HỮU
                          </span>
                        ) : null}
                      </div>

                      <div className="gacha-sprite-wrap">
                        {image ? (
                          <img src={image} alt={skin.name || skin.skinName || ''} />
                        ) : (
                          <span aria-hidden="true">?</span>
                        )}
                      </div>

                      <h2>
                        {skin.name ||
                          skin.skinName ||
                          String(skin.id)}
                      </h2>

                      {loaded && owned ? (
                        <UiverseButton
                          type="button"
                          className="gacha-equip-button"
                          disabled={selected || !!busy}
                          onClick={() => handleEquip(skin.id)}
                        >
                          {busy === `equip-${skin.id}`
                            ? 'Đang chọn…'
                            : selected
                              ? 'Đang dùng'
                              : 'Trang bị'}
                        </UiverseButton>
                      ) : loaded ? (
                        <div className="gacha-locked-label">Chưa sở hữu</div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {filteredCatalog.length === 0 && (
                <p className="gacha-skins-empty">
                  {loaded && displayCatalog.length === 0
                    ? 'Backend chưa trả về skin nào.'
                    : 'Không có skin nào trong mục này.'}
                </p>
              )}
            </main>
          )}

          {error && (
            <p className="gacha-feedback gacha-feedback--error" role="alert">
              {error}
            </p>
          )}

        </div>
      </section>

      {/* Toast nằm ngoài layout, không đẩy trang */}
      {insufficientPoints &&
        createPortal(
          <div
            className="gacha-insufficient-points"
            role="alert"
          >
            <span
              className="gacha-insufficient-points__icon"
              aria-hidden="true"
            >
              ⚠
            </span>

            <p>{insufficientPoints}</p>

            <button
              type="button"
              onClick={() => setInsufficientPoints('')}
              aria-label="Đóng thông báo"
            >
              ×
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
