'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import {
  Check,
  Copy,
  LocateFixed,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Store as StoreIcon,
  Users,
  X,
} from 'lucide-react';
import { storeByName } from '@/features/catalog/model';
import styles from './StoreMap.module.css';

type StoreBrand = 'Сільпо' | 'Рукавичка' | 'Близенько' | 'Сімі';

const storeIconCache = new Map<StoreBrand, L.DivIcon>();
const personIconCache = new Map<string, L.DivIcon>();
const storeClusterIconCache = new Map<string, L.DivIcon>();
const peopleClusterIconCache = new Map<string, L.DivIcon>();

type Store = {
  id: string;
  brand: StoreBrand;
  name: string;
  lat: number;
  lng: number;
  address: string;
  osmUrl?: string;
  openingHours?: string;
  phone?: string;
  website?: string;
};

type MapPerson = {
  id: string;
  displayName: string;
  lat: number;
  lng: number;
  groups: string[];
  expiresAt: string;
  color: string;
};

type MapGroup = {
  id: string;
  name: string;
  inviteCode: string;
  memberCount: number;
  isOwner: boolean;
};

type GeoPoint = { id: string; lat: number; lng: number };

type Cluster<T extends GeoPoint> = {
  id: string;
  items: T[];
  center: [number, number];
};

type MapCanvasProps = {
  stores: Store[];
  people: MapPerson[];
  selectedStore: Store | null;
  showStores: boolean;
  showPeople: boolean;
};

const BRAND_META: Record<
  StoreBrand,
  { color: string; logo: string; fallback: string; website: string }
> = {
  'Сільпо': {
    color: '#ff8200',
    logo: 'https://silpo.ua/favicon.ico',
    fallback: 'С',
    website: 'https://silpo.ua',
  },
  'Рукавичка': {
    color: '#f08c25',
    logo: 'https://rukavychka.ua/favicon.ico',
    fallback: 'Р',
    website: 'https://rukavychka.ua',
  },
  'Близенько': {
    color: '#bcf521',
    logo: 'https://blyzenko.ua/favicon.ico',
    fallback: 'Б',
    website: 'https://blyzenko.ua',
  },
  'Сімі': {
    color: '#2d0073',
    logo: 'https://simi.ua/favicon.ico',
    fallback: 'С',
    website: 'https://simi.ua',
  },
};

const LVIV_CENTER: [number, number] = [49.8397, 24.0297];

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[char];
  });
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toLocaleUpperCase('uk');
}

function storeIcon(brand: StoreBrand): L.DivIcon {
  const cached = storeIconCache.get(brand);
  if (cached) return cached;
  const meta = BRAND_META[brand];
  const html = `
    <span class="${styles.storeMarker}" style="--marker-brand:${meta.color}">
      <span class="${styles.storeFallback}">${escapeHtml(meta.fallback)}</span>
      <img class="${styles.storeLogo}" src="${meta.logo}" alt="" referrerpolicy="no-referrer" />
    </span>
  `;

  const icon = L.divIcon({
    className: 'fudo-leaflet-icon',
    html,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -22],
  });
  storeIconCache.set(brand, icon);
  return icon;
}

function personIcon(person: MapPerson): L.DivIcon {
  const cacheKey = `${person.color}:${initials(person.displayName)}`;
  const cached = personIconCache.get(cacheKey);
  if (cached) return cached;
  const html = `
    <span class="${styles.personMarker}" style="--avatar-color:${person.color}">
      ${escapeHtml(initials(person.displayName))}
    </span>
  `;

  const icon = L.divIcon({
    className: 'fudo-leaflet-icon',
    html,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -22],
  });
  personIconCache.set(cacheKey, icon);
  return icon;
}

function storeClusterIcon(items: Store[]): L.DivIcon {
  const cacheKey = `${items.length}:${[...new Set(items.map((item) => item.brand))].sort().join('|')}`;
  const cached = storeClusterIconCache.get(cacheKey);
  if (cached) return cached;
  const brands = [...new Set(items.map((item) => item.brand))].slice(0, 3);
  const brandDots = brands
    .map((brand) => {
      const meta = BRAND_META[brand];
      return `<span class="${styles.clusterBrand}" style="--marker-brand:${meta.color}">
        <img src="${meta.logo}" alt="" referrerpolicy="no-referrer" />
        <b>${escapeHtml(meta.fallback)}</b>
      </span>`;
    })
    .join('');

  const icon = L.divIcon({
    className: 'fudo-leaflet-icon',
    html: `<span class="${styles.storeCluster}">${brandDots}<strong>${items.length}</strong></span>`,
    iconSize: [72, 54],
    iconAnchor: [36, 27],
  });
  storeClusterIconCache.set(cacheKey, icon);
  return icon;
}

function peopleClusterIcon(items: MapPerson[]): L.DivIcon {
  const cacheKey = `${items.length}:${items.slice(0, 3).map((person) => `${person.color}-${initials(person.displayName)}`).join('|')}`;
  const cached = peopleClusterIconCache.get(cacheKey);
  if (cached) return cached;
  const avatars = items
    .slice(0, 3)
    .map(
      (person) =>
        `<span class="${styles.clusterAvatar}" style="--avatar-color:${person.color}">${escapeHtml(
          initials(person.displayName),
        )}</span>`,
    )
    .join('');

  const icon = L.divIcon({
    className: 'fudo-leaflet-icon',
    html: `<span class="${styles.peopleCluster}"><span class="${styles.avatarStack}">${avatars}</span><strong>${items.length}</strong></span>`,
    iconSize: [82, 54],
    iconAnchor: [41, 27],
  });
  peopleClusterIconCache.set(cacheKey, icon);
  return icon;
}

function clusterPoints<T extends GeoPoint>(
  points: T[],
  map: L.Map,
  bounds: L.LatLngBounds,
  zoom: number,
  clusterUntilZoom: number,
  cellSize: number,
): Cluster<T>[] {
  const visibleBounds = bounds.pad(0.12);
  const visible = points.filter((point) =>
    visibleBounds.contains([point.lat, point.lng]),
  );

  if (zoom >= clusterUntilZoom) {
    return visible.map((point) => ({
      id: point.id,
      items: [point],
      center: [point.lat, point.lng] as [number, number],
    }));
  }

  const cells = new Map<string, T[]>();

  for (const point of visible) {
    const pixel = map.latLngToContainerPoint([point.lat, point.lng]);
    const cellKey = `${Math.floor(pixel.x / cellSize)}:${Math.floor(
      pixel.y / cellSize,
    )}`;
    const bucket = cells.get(cellKey) ?? [];
    bucket.push(point);
    cells.set(cellKey, bucket);
  }

  return [...cells.entries()].map(([key, items]) => ({
    id: key,
    items,
    center: [
      items.reduce((sum, item) => sum + item.lat, 0) / items.length,
      items.reduce((sum, item) => sum + item.lng, 0) / items.length,
    ] as [number, number],
  }));
}

function MapCanvas({
  stores,
  people,
  selectedStore,
  showStores,
  showPeople,
}: MapCanvasProps) {
  const map = useMap();
  const [viewport, setViewport] = useState(() => ({
    bounds: map.getBounds(),
    zoom: map.getZoom(),
  }));

  const updateViewport = useCallback(() => {
    setViewport({ bounds: map.getBounds(), zoom: map.getZoom() });
  }, [map]);

  useEffect(() => {
    updateViewport();
    map.on('moveend zoomend resize', updateViewport);
    return () => {
      map.off('moveend zoomend resize', updateViewport);
    };
  }, [map, updateViewport]);

  useEffect(() => {
    if (selectedStore) {
      map.flyTo([selectedStore.lat, selectedStore.lng], 16, {
        duration: 0.65,
      });
    }
  }, [map, selectedStore]);

  const storeClusters = useMemo(
    () =>
      showStores
        ? clusterPoints(stores, map, viewport.bounds, viewport.zoom, 15, 78)
        : [],
    [map, showStores, stores, viewport],
  );

  const peopleClusters = useMemo(
    () =>
      showPeople
        ? clusterPoints(people, map, viewport.bounds, viewport.zoom, 16, 70)
        : [],
    [map, people, showPeople, viewport],
  );

  const zoomIntoCluster = (cluster: Cluster<GeoPoint>) => {
    map.flyTo(cluster.center, Math.min(map.getZoom() + 2, 18), {
      duration: 0.55,
    });
  };

  return (
    <>
      {storeClusters.map((cluster) => {
        if (cluster.items.length > 1) {
          return (
            <Marker
              key={`store-cluster-${cluster.id}`}
              position={cluster.center}
              icon={storeClusterIcon(cluster.items as Store[])}
              eventHandlers={{
                click: () => zoomIntoCluster(cluster),
              }}
            />
          );
        }

        const store = cluster.items[0] as Store;
        const catalogStore = storeByName(store.brand);

        return (
          <Marker
            key={`store-${store.id}`}
            position={[store.lat, store.lng]}
            icon={storeIcon(store.brand)}
          >
            <Popup className="fudo-map-popup">
              <div className={styles.popupCard}>
                <span
                  className={styles.popupEyebrow}
                  style={{ color: BRAND_META[store.brand].color }}
                >
                  Магазин · {store.brand}
                </span>
                <strong className={styles.popupTitle}>{store.name}</strong>
                <span className={styles.popupAddress}>
                  {store.address || 'Адресу не вказано в OpenStreetMap'}
                </span>
                {store.openingHours && (
                  <span className={styles.popupMeta}>
                    Години: {store.openingHours}
                  </span>
                )}
                {store.phone && (
                  <span className={styles.popupMeta}>Телефон: {store.phone}</span>
                )}
                <div className={styles.popupActions}>
                  {catalogStore && (
                    <Link href={`/stores/${catalogStore.id}`}>
                      Каталог Fudo
                    </Link>
                  )}
                  {store.osmUrl && (
                    <a href={store.osmUrl} target="_blank" rel="noreferrer">
                      OpenStreetMap ↗
                    </a>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {peopleClusters.map((cluster) => {
        if (cluster.items.length > 1) {
          return (
            <Marker
              key={`people-cluster-${cluster.id}`}
              position={cluster.center}
              icon={peopleClusterIcon(cluster.items as MapPerson[])}
              eventHandlers={{
                click: () => zoomIntoCluster(cluster),
              }}
            />
          );
        }

        const person = cluster.items[0] as MapPerson;

        return (
          <Marker
            key={`person-${person.id}`}
            position={[person.lat, person.lng]}
            icon={personIcon(person)}
          >
            <Popup className="fudo-map-popup">
              <div className={styles.popupCard}>
                <span className={styles.popupEyebrow}>Учасник групи</span>
                <strong className={styles.popupTitle}>{person.displayName}</strong>
                <span className={styles.popupAddress}>
                  {person.groups.join(' · ')}
                </span>
                <span className={styles.popupMeta}>
                  Показано приблизний район, не точну геолокацію.
                </span>
                <span className={styles.popupMeta}>
                  Локація автоматично зникне після завершення терміну поширення.
                </span>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

async function readJson<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'Не вдалося виконати запит.');
  }
  return data;
}

export default function StoreMap({ brand }: { brand: string }) {
  const [stores, setStores] = useState<Store[]>([]);
  const [people, setPeople] = useState<MapPerson[]>([]);
  const [groups, setGroups] = useState<MapGroup[]>([]);
  const [query, setQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [showStores, setShowStores] = useState(true);
  const [showPeople, setShowPeople] = useState(true);
  const [storesLoading, setStoresLoading] = useState(true);
  const [socialLoading, setSocialLoading] = useState(true);
  const [storeNotice, setStoreNotice] = useState('');
  const [socialNotice, setSocialNotice] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [copiedGroupId, setCopiedGroupId] = useState('');

  const loadStores = useCallback(async () => {
    const cacheKey = 'fudo-map-stores-v2';
    const cacheMaxAge = 7 * 24 * 60 * 60 * 1000;
    setStoresLoading(true);
    let hasCachedStores = false;

    // Use only previously received OSM records as an offline fallback.
    // This is a convenience cache, not a fabricated or bundled store directory.
    try {
      const cachedRaw = window.localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as {
          stores?: Store[];
          savedAt?: number;
        };
        const validStores = Array.isArray(cached.stores)
          ? cached.stores.filter(
              (store) =>
                store &&
                typeof store.id === 'string' &&
                ['Сільпо', 'Рукавичка', 'Близенько', 'Сімі'].includes(store.brand) &&
                Number.isFinite(store.lat) &&
                Number.isFinite(store.lng) &&
                store.lat >= 49.76 &&
                store.lat <= 49.92 &&
                store.lng >= 23.88 &&
                store.lng <= 24.18,
            )
          : [];
        if (validStores.length && typeof cached.savedAt === 'number') {
          hasCachedStores = true;
          setStores(validStores);
          setStoreNotice(
            Date.now() - cached.savedAt <= cacheMaxAge
              ? 'Показано збережені дані OpenStreetMap. Перевіряємо оновлення…'
              : 'Показано кешовані дані OpenStreetMap; вони можуть бути застарілими.',
          );
        }
      }
    } catch {
      // Ignore malformed or unavailable browser storage and continue online.
    }

    try {
      const response = await fetch('/api/stores', { cache: 'no-store' });
      const payload = await readJson<{
        stores: Store[];
        warning?: string;
        source?: string;
      }>(response);
      const freshStores = Array.isArray(payload.stores) ? payload.stores : [];
      if (freshStores.length) {
        setStores(freshStores);
        try {
          window.localStorage.setItem(
            cacheKey,
            JSON.stringify({ stores: freshStores, savedAt: Date.now() }),
          );
        } catch {
          // Storage may be full or disabled; the live results still work.
        }
      } else if (!hasCachedStores) {
        setStores([]);
      }
      setStoreNotice(
        freshStores.length
          ? payload.warning ?? ''
          : payload.warning ??
              'Наразі немає свіжих точок магазинів. Якщо раніше карта вже завантажувалась, перевір кешовані дані.',
      );
    } catch (error) {
      setStoreNotice(
        hasCachedStores
          ? 'Не вдалося оновити магазини. Показано останні збережені дані OpenStreetMap.'
          : error instanceof Error
            ? error.message
            : 'Не вдалося завантажити магазини. Спробуйте оновити список.',
      );
    } finally {
      setStoresLoading(false);
    }
  }, []);

  const loadSocial = useCallback(async () => {
    setSocialLoading(true);
    try {
      const [groupsResponse, peopleResponse] = await Promise.all([
        fetch('/api/map/groups', { cache: 'no-store' }),
        fetch('/api/map/people', { cache: 'no-store' }),
      ]);

      if (groupsResponse.status === 401 || peopleResponse.status === 401) {
        setAuthRequired(true);
        setGroups([]);
        setPeople([]);
        setSharing(false);
        return;
      }

      const groupsPayload = await readJson<{ groups: MapGroup[] }>(
        groupsResponse,
      );
      const peoplePayload = await readJson<{
        people: MapPerson[];
        sharing: boolean;
      }>(peopleResponse);

      setAuthRequired(false);
      setGroups(groupsPayload.groups ?? []);
      setPeople(peoplePayload.people ?? []);
      setSharing(Boolean(peoplePayload.sharing));
      setSocialNotice('');
    } catch (error) {
      setSocialNotice(
        error instanceof Error
          ? error.message
          : 'Соціальна карта тимчасово недоступна.',
      );
    } finally {
      setSocialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStores();
    void loadSocial();
  }, [loadSocial, loadStores]);

  useEffect(() => {
    if (!sharing) return;
    const expiry = Math.min(...people.map(p => Date.parse(p.expiresAt)));
    if (!Number.isFinite(expiry)) return;
    const timer = window.setTimeout(() => {
      setPeople([]);
      setSharing(false);
      void loadSocial();
    }, Math.max(0, expiry - Date.now()) + 50);
    return () => window.clearTimeout(timer);
  }, [people, sharing, loadSocial]);

  const filteredStores = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('uk');

    return stores.filter((store) => {
      const matchesBrand = brand === 'Усі' || store.brand === brand;
      const searchable = `${store.brand} ${store.name} ${store.address}`.toLocaleLowerCase(
        'uk',
      );
      return matchesBrand && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [brand, query, stores]);

  const filteredPeople = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('uk');
    if (!normalizedQuery) return people;
    return people.filter((person) =>
      `${person.displayName} ${person.groups.join(' ')}`
        .toLocaleLowerCase('uk')
        .includes(normalizedQuery),
    );
  }, [people, query]);

  const handleShareLocation = async () => {
    if (!navigator.geolocation) {
      setToast('Цей браузер не підтримує визначення геолокації.');
      return;
    }

    setShareBusy(true);
    setToast('');

    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 12000,
            maximumAge: 60000,
          });
        },
      );

      const response = await fetch('/api/map/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: Math.round(position.coords.latitude * 100) / 100,
          longitude: Math.round(position.coords.longitude * 100) / 100,
          consent: true,
        }),
      });

      await readJson<{ ok: boolean }>(response);
      setToast(
        'Ти поділився приблизним районом на 15 хвилин. Точні координати не показуються.',
      );
      await loadSocial();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Не вдалося поділитися локацією.';
      setToast(message);
    } finally {
      setShareBusy(false);
    }
  };

  const handleStopSharing = async () => {
    setShareBusy(true);
    try {
      const response = await fetch('/api/map/presence', { method: 'DELETE' });
      await readJson<{ ok: boolean }>(response);
      setSharing(false);
      setToast('Поширення локації зупинено.');
      await loadSocial();
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Не вдалося зупинити поширення.',
      );
    } finally {
      setShareBusy(false);
    }
  };

  const handleCreateGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (groupName.trim().length < 2) return;

    setGroupBusy(true);
    try {
      const response = await fetch('/api/map/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: groupName.trim() }),
      });
      const payload = await readJson<{ group: MapGroup }>(response);
      setGroupName('');
      setToast(`Групу створено. Код запрошення: ${payload.group.inviteCode}`);
      await loadSocial();
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Не вдалося створити групу.');
    } finally {
      setGroupBusy(false);
    }
  };

  const handleJoinGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inviteCode.trim()) return;

    setGroupBusy(true);
    try {
      const response = await fetch('/api/map/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim() }),
      });
      await readJson<{ group: MapGroup }>(response);
      setInviteCode('');
      setToast('Ти приєднався до групи.');
      await loadSocial();
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Не вдалося приєднатися.');
    } finally {
      setGroupBusy(false);
    }
  };

  const handleLeaveGroup = async (group: MapGroup) => {
    const confirmed = window.confirm(
      group.isOwner
        ? `Видалити групу «${group.name}» для всіх учасників?`
        : `Вийти з групи «${group.name}»?`,
    );
    if (!confirmed) return;

    setGroupBusy(true);
    try {
      const response = await fetch(
        `/api/map/groups?groupId=${encodeURIComponent(group.id)}`,
        { method: 'DELETE' },
      );
      await readJson<{ ok: boolean }>(response);
      setToast(group.isOwner ? 'Групу видалено.' : 'Ти вийшов із групи.');
      await loadSocial();
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Не вдалося змінити групу.');
    } finally {
      setGroupBusy(false);
    }
  };

  const copyInviteCode = async (group: MapGroup) => {
    try {
      await navigator.clipboard.writeText(group.inviteCode);
      setCopiedGroupId(group.id);
      setToast(`Код групи «${group.name}» скопійовано.`);
      window.setTimeout(() => setCopiedGroupId(''), 1800);
    } catch {
      setToast(`Код запрошення: ${group.inviteCode}`);
    }
  };

  const showStoresOnMap = showStores;
  const showPeopleOnMap = showPeople && !authRequired;

  return (
    <section className={styles.mapExperience} aria-label="Інтерактивна карта Fudo">
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <div className={styles.sidebarTitleRow}>
            <span className={styles.sidebarIcon}>
              <MapPin size={18} />
            </span>
            <div>
              <span className={styles.sidebarEyebrow}>FUDO MAP</span>
              <h2>Місто поруч</h2>
            </div>
          </div>
          <p>Магазини, друзі та твої групи на одній карті.</p>
        </div>

        <label className={styles.searchBox}>
          <Search size={17} aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Пошук магазину або групи"
            aria-label="Пошук магазину або учасника групи"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистити пошук"
            >
              <X size={15} />
            </button>
          )}
        </label>

        <div className={styles.layerControls} aria-label="Шари карти">
          <button
            type="button"
            aria-pressed={showStores}
            className={showStores ? styles.layerActive : styles.layerButton}
            onClick={() => setShowStores((value) => !value)}
          >
            <StoreIcon size={15} />
            Магазини
            <span>{filteredStores.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={showPeople}
            className={showPeople ? styles.layerActive : styles.layerButton}
            onClick={() => setShowPeople((value) => !value)}
          >
            <Users size={15} />
            Люди
            <span>{filteredPeople.length}</span>
          </button>
        </div>

        <div className={styles.sidebarContent}>
          {showStores && (
            <section className={styles.listSection}>
              <div className={styles.sectionHeading}>
                <h3>Магазини поблизу</h3>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => void loadStores()}
                  aria-label="Оновити магазини"
                  title="Оновити"
                  disabled={storesLoading}
                >
                  <RefreshCw
                    size={15}
                    className={storesLoading ? styles.spinning : ''}
                  />
                </button>
              </div>

              {storesLoading ? (
                <p className={styles.mutedText}>Завантажуємо магазини…</p>
              ) : filteredStores.length ? (
                <div className={styles.resultList}>
                  {filteredStores.slice(0, 60).map((store) => (
                    <button
                      type="button"
                      key={store.id}
                      className={`${styles.storeRow} ${
                        selectedStore?.id === store.id ? styles.storeRowSelected : ''
                      }`}
                      onClick={() => setSelectedStore(store)}
                    >
                      <span
                        className={styles.storeRowLogo}
                        style={{ '--marker-brand': BRAND_META[store.brand].color } as CSSProperties}
                      >
                        <img
                          src={BRAND_META[store.brand].logo}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <b>{BRAND_META[store.brand].fallback}</b>
                      </span>
                      <span className={styles.storeRowText}>
                        <strong>{store.name}</strong>
                        <small>{store.address || store.brand}</small>
                      </span>
                      <span className={styles.rowChevron}>›</span>
                    </button>
                  ))}
                  {filteredStores.length > 60 && (
                    <p className={styles.mutedText}>
                      Показано перші 60 із {filteredStores.length}. Звузь пошук, щоб знайти потрібний магазин.
                    </p>
                  )}
                </div>
              ) : (
                <p className={styles.emptyText}>
                  За цим фільтром магазинів не знайдено.
                </p>
              )}

              {storeNotice && (
                <p className={styles.inlineNotice} role="status">
                  {storeNotice}
                </p>
              )}
            </section>
          )}

          {showPeople && (
            <section className={styles.listSection}>
              <div className={styles.sectionHeading}>
                <h3>Люди та групи</h3>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => void loadSocial()}
                  aria-label="Оновити учасників"
                  title="Оновити"
                  disabled={socialLoading}
                >
                  <RefreshCw
                    size={15}
                    className={socialLoading ? styles.spinning : ''}
                  />
                </button>
              </div>

              {authRequired ? (
                <div className={styles.authPrompt}>
                  <Users size={22} />
                  <strong>Увійди, щоб користуватися групами</strong>
                  <span>Локації бачать лише учасники спільної групи, які самі ввімкнули поширення.</span>
                  <Link href="/login?next=/maps">Увійти в Fudo</Link>
                </div>
              ) : socialLoading ? (
                <p className={styles.mutedText}>Завантажуємо групи…</p>
              ) : (
                <>
                  {groups.length ? (
                    <div className={styles.groupList}>
                      {groups.map((group) => (
                        <div className={styles.groupCard} key={group.id}>
                          <div className={styles.groupCardTop}>
                            <span className={styles.groupAvatar}>
                              <Users size={16} />
                            </span>
                            <div className={styles.groupCardName}>
                              <strong>{group.name}</strong>
                              <small>{group.memberCount} учасн.</small>
                            </div>
                            <button
                              type="button"
                              className={styles.iconButton}
                              onClick={() => void handleLeaveGroup(group)}
                              aria-label={group.isOwner ? 'Видалити групу' : 'Вийти з групи'}
                              title={group.isOwner ? 'Видалити групу' : 'Вийти'}
                              disabled={groupBusy}
                            >
                              <X size={15} />
                            </button>
                          </div>
                          <div className={styles.inviteRow}>
                            <code>{group.inviteCode}</code>
                            <button
                              type="button"
                              onClick={() => void copyInviteCode(group)}
                              aria-label="Скопіювати код групи"
                            >
                              {copiedGroupId === group.id ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.emptyText}>
                      Поки немає груп. Створи свою або приєднайся за кодом.
                    </p>
                  )}

                  <details className={styles.groupTools}>
                    <summary>
                      <Plus size={15} />
                      Створити або приєднатися
                    </summary>
                    <form onSubmit={handleCreateGroup} className={styles.groupForm}>
                      <label>
                        Нова група
                        <input
                          value={groupName}
                          onChange={(event) => setGroupName(event.target.value)}
                          maxLength={36}
                          minLength={2}
                          placeholder="Наприклад, Друзі з потоку"
                        />
                      </label>
                      <button type="submit" disabled={groupBusy || groupName.trim().length < 2}>
                        Створити групу
                      </button>
                    </form>
                    <form onSubmit={handleJoinGroup} className={styles.groupForm}>
                      <label>
                        Код запрошення
                        <input
                          value={inviteCode}
                          onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                          maxLength={12}
                          placeholder="Введи код групи"
                        />
                      </label>
                      <button type="submit" disabled={groupBusy || !inviteCode.trim()}>
                        Приєднатися
                      </button>
                    </form>
                  </details>

                  <div className={styles.shareCard}>
                    <div className={styles.shareCardHeading}>
                      <span className={styles.shareIcon}>
                        <LocateFixed size={17} />
                      </span>
                      <div>
                        <strong>Поділитися районом</strong>
                        <small>Лише з учасниками твоїх груп</small>
                      </div>
                    </div>
                    <p>
                      Локація округлюється приблизно до району та діє 15 хвилин. Точна геопозиція не показується, фонове відстеження не використовується.
                    </p>
                    {sharing ? (
                      <button
                        type="button"
                        className={styles.stopShareButton}
                        onClick={() => void handleStopSharing()}
                        disabled={shareBusy}
                      >
                        <X size={15} />
                        Зупинити поширення
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.shareButton}
                        onClick={() => void handleShareLocation()}
                        disabled={shareBusy || groups.length === 0}
                      >
                        <LocateFixed size={15} />
                        {shareBusy ? 'Отримуємо дозвіл…' : 'Поділитися приблизною локацією'}
                      </button>
                    )}
                    {!groups.length && (
                      <small className={styles.shareHint}>
                        Спочатку створи групу або приєднайся до наявної.
                      </small>
                    )}
                  </div>

                  {filteredPeople.length ? (
                    <div className={styles.peopleList}>
                      {filteredPeople.map((person) => (
                        <div className={styles.personRow} key={person.id}>
                          <span
                            className={styles.personAvatar}
                            style={{ '--avatar-color': person.color } as CSSProperties}
                          >
                            {initials(person.displayName)}
                          </span>
                          <span>
                            <strong>{person.displayName}</strong>
                            <small>{person.groups.join(' · ')}</small>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.emptyText}>
                      Ніхто з учасників твоїх груп зараз не поділився приблизною локацією.
                    </p>
                  )}
                </>
              )}

              {socialNotice && (
                <p className={styles.inlineNotice} role="status">
                  {socialNotice}
                </p>
              )}
            </section>
          )}
        </div>

        {toast && (
          <div className={styles.toast} role="status">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} aria-label="Закрити повідомлення">
              <X size={14} />
            </button>
          </div>
        )}
      </aside>

      <div className={styles.mapStage}>
        <div className={styles.mapTopBar}>
          <div>
            <span className={styles.mapEyebrow}>ЛЬВІВ · УКРАЇНА</span>
            <strong>Твоя мапа міста</strong>
          </div>
          <div className={styles.mapTopActions}>
            <span className={styles.liveBadge}>
              <span />
              {people.length ? `${people.length} у групах` : 'Соціальна карта'}
            </span>
            <button
              type="button"
              className={styles.mapRefresh}
              onClick={() => {
                void loadStores();
                void loadSocial();
              }}
              title="Оновити карту"
              aria-label="Оновити карту"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        <div className={styles.mapViewport}>
          <MapContainer
            center={LVIV_CENTER}
            zoom={13}
            minZoom={11}
            maxZoom={19}
            scrollWheelZoom
            zoomControl={false}
            preferCanvas
            style={{ width: '100%', height: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
            <MapCanvas
              stores={filteredStores}
              people={filteredPeople}
              selectedStore={selectedStore}
              showStores={showStoresOnMap}
              showPeople={showPeopleOnMap}
            />
            <ZoomControl position="bottomright" />
          </MapContainer>
          <div className={styles.mapLegend}>
            <span><i className={styles.legendStore} /> Магазини</span>
            <span><i className={styles.legendPerson} /> Учасники груп</span>
          </div>
          <div className={styles.mapAttributionNote}>
            Люди відображаються лише після добровільного ввімкнення поширення.
          </div>
        </div>
      </div>
    </section>
  );
}

