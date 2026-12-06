import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  ChefHat,
  Coffee,
  Database,
  Gift,
  History,
  Info,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';

type ViewMode = 'client' | 'owner';
type KitchenStatus = 'pending_kitchen' | 'confirmed_kitchen';

interface CatalogItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  tag?: string;
  stock: number;
  available: boolean;
}

interface LoyaltySettings {
  pointsPerDollar: number;
  frequentVisitsThreshold: number;
  frequentSpendThreshold: number;
  rewardGoal: number;
  rewardTitle: string;
  rewardDiscount: number;
}

interface PointTransaction {
  id: string;
  createdAt: string;
  label: string;
  pointsDelta: number;
  amountUsd: number;
  kind: 'purchase' | 'redeem' | 'reset';
}

interface OrderLineItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

interface KitchenOrder {
  id: string;
  createdAt: string;
  customerName: string;
  lines: OrderLineItem[];
  itemCount: number;
  subtotalUsd: number;
  discountUsd: number;
  totalUsd: number;
  earnedPoints: number;
  redeemedPoints: number;
  rewardTitle?: string;
  status: KitchenStatus;
  whatsappSent: boolean;
}

interface BrandConfig {
  tabLabel: string;
  brandName: string;
  taglineSmallItalic: string;
  eyebrowBadge: string;
  heroTitleTop: string;
  heroTitleAccent: string;
  heroCtaLabel: string;
  navCatalogLabel: string;
  catalogEyebrow: string;
  catalogHeading: string;
  catalogSubtitle: string;
  ownerBackToCatalogLabel: string;
  subtitle: string;
  locationBadge: string;
  defaultAccentColor: string;
  logoCandidates: string[];
  whatsappPhone: string;
  clientLabel: string;
  defaultCustomerName: string;
  pillarOne: string;
  pillarTwo: string;
  pillarThree: string;
  categories: string[];
  loyalty: LoyaltySettings;
  items: CatalogItem[];
}


interface PersistedDemoState {
  version: 1;
  config: BrandConfig;
  customerName: string;
  customerPoints: number;
  customerVisits: number;
  totalSpend: number;
  transactions: PointTransaction[];
  orders: KitchenOrder[];
}

const STORAGE_COLOR_KEY = 'verde_para_empezar_color_v1';
const STORAGE_DEMO_KEY = 'verde_para_empezar_demo_v1';

const VERDE_PARA_EMPEZAR_CONFIG: BrandConfig = {
  tabLabel: 'Verde para empezar · RESTAURANT',
  brandName: 'VERDE PARA EMPEZAR',
  taglineSmallItalic: 'Restaurant · Sabor fresco cada día',
  eyebrowBadge: 'Cocina fresca · Ingredientes locales · Mesa y llevar',
  heroTitleTop: 'Un nuevo comienzo',
  heroTitleAccent: 'en cada plato.',
  heroCtaLabel: 'Descubrir la carta',
  navCatalogLabel: 'Carta',
  catalogEyebrow: 'Desayunos · Especialidades de la casa · Bebidas',
  catalogHeading: 'Menú y especialidades',
  catalogSubtitle:
    'Preparaciones frescas del día con ingredientes seleccionados. Disfruta tu visita y acumula puntos en cada pedido confirmado.',
  ownerBackToCatalogLabel: 'Volver a la carta',
  subtitle:
    'Propuestas frescas, desayunos, platos de la casa y bebidas preparadas al momento con el sello de Verde para empezar.',
  locationBadge: 'Restaurant · Atención en mesa y pedidos',
  defaultAccentColor: '#14532D',
  logoCandidates: [
    '/verdeparaempezar.jpeg',
    '/verde-para-empezar.png',
    '/verde-para-empezar.jpg',
    '/verde-para-empezar.jpeg',
    '/verde-para-empezar.webp',
  ],
  whatsappPhone: '',
  clientLabel: 'Comensal',
  defaultCustomerName: 'Invitado',
  pillarOne: 'Ingredientes frescos',
  pillarTwo: 'Pedido ágil',
  pillarThree: 'Club de puntos',
  categories: [
    'Todos',
    'Desayunos y verdes',
    'Platos de la casa',
    'Bebidas naturales',
  ],
  loyalty: {
    pointsPerDollar: 10,
    frequentVisitsThreshold: 3,
    frequentSpendThreshold: 25,
    rewardGoal: 250,
    rewardTitle: 'Bebida natural o porción de cortesía',
    rewardDiscount: 5,
  },
  items: [
    {
      id: 'vpe-1',
      name: 'Verde Tradicional de la Casa',
      description:
        'Tigrillo o majado de verde preparado al momento con queso fresco, hierbitas y toque de la casa.',
      price: 5.5,
      category: 'Desayunos y verdes',
      tag: 'Favorito',
      stock: 15,
      available: true,
    },
    {
      id: 'vpe-2',
      name: 'Desayuno Amanecer Verde',
      description:
        'Preparación de verde, huevos al gusto, acompañamientos frescos y bebida caliente o jugo natural.',
      price: 7.5,
      category: 'Desayunos y verdes',
      tag: 'Mañanas',
      stock: 12,
      available: true,
    },
    {
      id: 'vpe-3',
      name: 'Plato Especial del Chef',
      description:
        'Plato fuerte de temporada con guarniciones frescas y receta característica del restaurante.',
      price: 11,
      category: 'Platos de la casa',
      tag: 'Especialidad',
      stock: 10,
      available: true,
    },
    {
      id: 'vpe-4',
      name: 'Jugo Natural o Infusión Fresca',
      description:
        'Bebida natural recién preparada para acompañar tus comidas a cualquier hora.',
      price: 2.5,
      category: 'Bebidas naturales',
      stock: 25,
      available: true,
    },
  ],
};

const money = (value: number) =>
  new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);

const nowTimeLabel = () =>
  new Intl.DateTimeFormat('es-EC', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

function readStorage(key: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function writeStorage(key: string, value: string) {
  if (typeof window === 'undefined') return;
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

function readDemoStorage(): PersistedDemoState | null {
  const raw = readStorage(STORAGE_DEMO_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedDemoState>;
    if (
      parsed.version !== 1 ||
      !parsed.config ||
      !Array.isArray(parsed.config.items) ||
      !parsed.config.loyalty ||
      !Array.isArray(parsed.orders) ||
      !Array.isArray(parsed.transactions)
    ) {
      return null;
    }

    return {
      version: 1,
      config: parsed.config,
      customerName: typeof parsed.customerName === 'string' ? parsed.customerName : VERDE_PARA_EMPEZAR_CONFIG.defaultCustomerName,
      customerPoints: Number.isFinite(parsed.customerPoints) ? Number(parsed.customerPoints) : 0,
      customerVisits: Number.isFinite(parsed.customerVisits) ? Number(parsed.customerVisits) : 0,
      totalSpend: Number.isFinite(parsed.totalSpend) ? Number(parsed.totalSpend) : 0,
      transactions: parsed.transactions,
      orders: parsed.orders,
    };
  } catch {
    return null;
  }
}

function toHex(n: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(n)));
  return clamped.toString(16).padStart(2, '0');
}

function parseRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 20, g: 83, b: 45 };
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function getContrastTextColor(hex: string): string {
  const { r, g, b } = parseRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64 ? '#10291A' : '#FFFFFF';
}

function extractDominantColorFromImage(imgElement: HTMLImageElement): string | null {
  try {
    const canvas = document.createElement('canvas');
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(imgElement, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let weightSum = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a < 140) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;

      if (max < 35 || (sat < 0.22 && max > 210)) continue;

      const weight = 1 + sat * 3;
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      weightSum += weight;
    }

    if (weightSum === 0) return null;

    return '#' + toHex(rSum / weightSum) + toHex(gSum / weightSum) + toHex(bSum / weightSum);
  } catch {
    return null;
  }
}

function AbbaMendLogoBadge() {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src="/logoAbbaMend.png"
        alt="Logo AbbaMend"
        onError={() => setImgFailed(true)}
        className="h-10 w-10 shrink-0 rounded-xl border border-[#D8B472] bg-transparent object-contain p-0.5 mix-blend-multiply"
        draggable={false}
      />
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border border-[#D8B472] bg-[#FFFDF9] text-[#14532D]">
      <span className="text-[11px] font-black leading-none tracking-tight text-[#14532D]">
        AM
      </span>
      <span className="mt-0.5 text-[7px] font-extrabold uppercase tracking-widest text-[#9A6710]">
        Abba
      </span>
    </div>
  );
}

function BrandWatermarkPattern({ accentColor }: { accentColor: string }) {
  const patternSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220" fill="none">
      <g transform="translate(36 32) rotate(-14)" stroke="${accentColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M26 52V20"/>
        <path d="M26 28c-8-8-18-8-22-1 6 5 15 4 22-1z"/>
        <path d="M26 28c8-8 18-8 22-1-6 5-15 4-22-1z"/>
        <path d="M26 38c-7-6-16-6-20 0 5 4 13 3 20 0z"/>
        <path d="M26 38c7-6 16-6 20 0-5 4-13 3-20 0z"/>
      </g>
      <g transform="translate(148 44) rotate(18)">
        <circle cx="16" cy="18" r="10" stroke="#C88A1E" stroke-width="1.5"/>
        <path d="M4 28h24" stroke="#C88A1E" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <g transform="translate(116 138) rotate(-10)">
        <text x="0" y="14" fill="${accentColor}" font-family="Georgia, serif" font-style="italic" font-size="11" letter-spacing="1.2">Verde para empezar</text>
      </g>
      <g transform="translate(46 146) rotate(12)">
        <ellipse cx="12" cy="15" rx="7.5" ry="11" stroke="${accentColor}" stroke-width="1.4"/>
        <path d="M12 4c-1.5 4 1.5 7 0 11s-1.5 7 0 11" stroke="${accentColor}" stroke-width="1.3" stroke-linecap="round"/>
      </g>
    </svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.065]"
      style={{
        backgroundImage: `url("data:image/svg+xml,${patternSvg}")`,
        backgroundSize: '220px 220px',
        backgroundRepeat: 'repeat',
      }}
    />
  );
}

function BrandLogoBadge({
  brandName,
  logoCandidates,
  accentColor,
  size = 76,
  shape = 'circle',
  onColorExtracted,
}: {
  brandName: string;
  logoCandidates: string[];
  accentColor: string;
  size?: number;
  shape?: 'circle' | 'banner';
  onColorExtracted?: (hex: string) => void;
}) {
  const sources = useMemo(
    () => Array.from(new Set(logoCandidates.filter(Boolean))),
    [logoCandidates]
  );

  const [candidateIdx, setCandidateIdx] = useState<number>(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [sources]);

  const activeSrc = sources[candidateIdx];

  if (shape === 'banner') {
    if (activeSrc) {
      return (
        <div
          className="flex h-44 w-full items-center justify-center overflow-hidden rounded-[1.5rem] border border-[#D5C3A3] bg-[#FFFDF9] shadow-[0_12px_28px_rgba(16,41,26,0.12)] sm:h-52"
          style={{
            boxShadow: `0 0 0 2px ${accentColor}2E, 0 12px 28px rgba(16,41,26,0.12)`,
          }}
        >
          <img
            src={activeSrc}
            alt={brandName}
            crossOrigin="anonymous"
            onLoad={(e) => {
              const hex = extractDominantColorFromImage(e.currentTarget);
              if (hex && onColorExtracted) onColorExtracted(hex);
            }}
            onError={() => setCandidateIdx((prev) => prev + 1)}
            className="h-full w-full object-contain p-3"
            draggable={false}
          />
        </div>
      );
    }

    return (
      <div
        className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-[1.5rem] border border-dashed border-[#C88A1E]/70 bg-[#FFFDF9]/85 text-center sm:h-52"
        style={{ color: accentColor }}
      >
        <UtensilsCrossed size={34} />
        <span className="font-editorial text-sm font-bold">{brandName}</span>
      </div>
    );
  }

  if (activeSrc) {
    return (
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFFDF9] shadow-[0_10px_28px_rgba(16,41,26,0.22)] ring-2"
        style={{
          width: size,
          height: size,
          borderColor: '#C88A1E',
          boxShadow: `0 0 0 2px ${accentColor}66, 0 10px 28px rgba(16,41,26,0.25)`,
        }}
      >
        <img
          src={activeSrc}
          alt={brandName}
          crossOrigin="anonymous"
          onLoad={(e) => {
            const hex = extractDominantColorFromImage(e.currentTarget);
            if (hex && onColorExtracted) onColorExtracted(hex);
          }}
          onError={() => setCandidateIdx((prev) => prev + 1)}
          className="h-full w-full object-contain p-1"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full shadow-[0_10px_28px_rgba(16,41,26,0.22)] ring-2 ring-[#C88A1E]/70"
      style={{
        width: size,
        height: size,
        backgroundColor: accentColor,
        color: getContrastTextColor(accentColor),
      }}
    >
      <UtensilsCrossed size={Math.round(size * 0.42)} />
    </div>
  );
}

function SectionEyebrow({
  children,
  accentColor,
}: {
  children: ReactNode;
  accentColor: string;
}) {
  return (
    <div
      className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em]"
      style={{ color: accentColor }}
    >
      <span className="h-[2px] w-6 rounded-full bg-[#C88A1E]" />
      {children}
    </div>
  );
}

function HeroBotanicalWatermark() {
  const patternSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="190" height="190" viewBox="0 0 190 190" fill="none">
      <g transform="translate(36 34) rotate(-14)" stroke="#14532D" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M26 52V18"/>
        <path d="M26 26c-8-8-18-8-22-1 6 5 15 4 22-1z"/>
        <path d="M26 26c8-8 18-8 22-1-6 5-15 4-22-1z"/>
        <path d="M26 38c-7-6-16-6-20 0 5 4 13 3 20 0z"/>
        <path d="M26 38c7-6 16-6 20 0-5 4-13 3-20 0z"/>
      </g>
      <g transform="translate(116 108) rotate(16)" stroke="#C88A1E" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="22" cy="24" r="12"/>
        <path d="M6 38h32"/>
        <path d="M22 6v4"/>
        <path d="M10 12l3 3"/>
        <path d="M34 12l-3 3"/>
      </g>
    </svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 opacity-[0.09]"
      style={{
        backgroundImage: `url("data:image/svg+xml,${patternSvg}")`,
        backgroundSize: '190px 190px',
        backgroundRepeat: 'repeat',
      }}
    />
  );
}

export default function App() {
  const [savedDemo] = useState<PersistedDemoState | null>(() => readDemoStorage());
  const [config, setConfig] = useState<BrandConfig>(() =>
    savedDemo?.config
      ? {
          ...savedDemo.config,
          loyalty: {
            ...savedDemo.config.loyalty,
            rewardGoal: Math.max(250, Number(savedDemo.config.loyalty.rewardGoal) || 250),
          },
        }
      : VERDE_PARA_EMPEZAR_CONFIG
  );
  const [accentColor, setAccentColor] = useState<string>(
    () => readStorage(STORAGE_COLOR_KEY) || VERDE_PARA_EMPEZAR_CONFIG.defaultAccentColor
  );
  const [mode, setMode] = useState<ViewMode>('client');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState<string>(
    savedDemo?.customerName ?? VERDE_PARA_EMPEZAR_CONFIG.defaultCustomerName
  );
  const [customerPoints, setCustomerPoints] = useState<number>(savedDemo?.customerPoints ?? 0);
  const [customerVisits, setCustomerVisits] = useState<number>(savedDemo?.customerVisits ?? 0);
  const [totalSpend, setTotalSpend] = useState<number>(savedDemo?.totalSpend ?? 0);
  const [transactions, setTransactions] = useState<PointTransaction[]>(savedDemo?.transactions ?? []);
  const [orders, setOrders] = useState<KitchenOrder[]>(savedDemo?.orders ?? []);
  const [redeemReward, setRedeemReward] = useState(false);
  const [selectedReward, setSelectedReward] = useState<'free_drink' | 'second_tigrillo_half'>('free_drink');
  const [statusNotice, setStatusNotice] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('5.5');
  const [newItemStock, setNewItemStock] = useState('10');
  const [newItemCategory, setNewItemCategory] = useState<string>('Desayunos y verdes');
  const [newItemTag, setNewItemTag] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');

  const activeAccent = accentColor || config.defaultAccentColor;
  const accentBtnText = getContrastTextColor(activeAccent);

  const visibleItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase('es');
    return config.items.filter((item) => {
      const matchesCategory = selectedCategory === 'Todos' || item.category === selectedCategory;
      const matchesSearch =
        !normalizedSearch ||
        `${item.name} ${item.description} ${item.category}`
          .toLocaleLowerCase('es')
          .includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [config.items, searchTerm, selectedCategory]);

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, quantity]) => {
          const item = config.items.find((entry) => entry.id === id);
          const effectiveMax = item ? Math.max(0, item.stock) : 0;
          return item && quantity > 0 && item.available && effectiveMax > 0
            ? { item, quantity: Math.min(quantity, effectiveMax) }
            : null;
        })
        .filter(
          (entry): entry is { item: CatalogItem; quantity: number } =>
            entry !== null && entry.quantity > 0
        ),
    [cart, config.items]
  );

  const itemCount = cartItems.reduce((total, entry) => total + entry.quantity, 0);
  const subtotal = cartItems.reduce((total, entry) => total + entry.item.price * entry.quantity, 0);
  const estimatedEarnedPoints = Math.floor(subtotal * config.loyalty.pointsPerDollar);
  const projectedPoints = customerPoints + estimatedEarnedPoints;
  const projectedVisits = customerVisits + (itemCount > 0 ? 1 : 0);
  const projectedSpend = Number((totalSpend + subtotal).toFixed(2));

  const isFrequentCustomer = useMemo(() => {
    const meetsVisits = customerVisits >= Math.max(1, config.loyalty.frequentVisitsThreshold);
    const meetsSpend = totalSpend >= Math.max(0, config.loyalty.frequentSpendThreshold);
    const meetsPoints = customerPoints >= Math.max(1, config.loyalty.rewardGoal);
    return meetsVisits || meetsSpend || meetsPoints;
  }, [
    customerVisits,
    config.loyalty.frequentVisitsThreshold,
    totalSpend,
    config.loyalty.frequentSpendThreshold,
    customerPoints,
    config.loyalty.rewardGoal,
  ]);

  const projectedIsFrequent = useMemo(() => {
    const meetsVisits = projectedVisits >= Math.max(1, config.loyalty.frequentVisitsThreshold);
    const meetsSpend = projectedSpend >= Math.max(0, config.loyalty.frequentSpendThreshold);
    const meetsPoints = projectedPoints >= Math.max(1, config.loyalty.rewardGoal);
    return meetsVisits || meetsSpend || meetsPoints;
  }, [
    projectedVisits,
    config.loyalty.frequentVisitsThreshold,
    projectedSpend,
    config.loyalty.frequentSpendThreshold,
    projectedPoints,
    config.loyalty.rewardGoal,
  ]);

  useEffect(() => {
    const snapshot: PersistedDemoState = {
      version: 1,
      config,
      customerName,
      customerPoints,
      customerVisits,
      totalSpend,
      transactions,
      orders,
    };
    writeStorage(STORAGE_DEMO_KEY, JSON.stringify(snapshot));
  }, [config, customerName, customerPoints, customerVisits, totalSpend, transactions, orders]);

  const handleSaveAccent = (hex: string) => {
    writeStorage(STORAGE_COLOR_KEY, hex);
    setAccentColor((prev) => (prev === hex ? prev : hex));
  };

  const updateLoyalty = (patch: Partial<LoyaltySettings>) => {
    setConfig((current) => ({
      ...current,
      loyalty: {
        ...current.loyalty,
        ...patch,
      },
    }));
  };

  const updateItem = (itemId: string, updates: Partial<CatalogItem>) => {
    setConfig((current) => ({
      ...current,
      items: current.items.map((item) => {
        if (item.id !== itemId) return item;
        const merged = { ...item, ...updates };
        const nextStock = Math.max(0, Number(merged.stock) || 0);
        return {
          ...merged,
          stock: nextStock,
          available: updates.available !== undefined ? updates.available : nextStock > 0,
        };
      }),
    }));

    if (updates.available === false || updates.stock === 0) {
      setCart((prev) => {
        if (!prev[itemId]) return prev;
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    }
  };

  const handleAddCatalogItem = () => {
    const cleanName = newItemName.trim();
    const parsedPrice = Math.max(0, Number(newItemPrice) || 0);
    const parsedStock = Math.max(0, Math.floor(Number(newItemStock) || 0));
    if (!cleanName) return;

    const newItem: CatalogItem = {
      id: `item-${Date.now()}`,
      name: cleanName,
      description:
        newItemDesc.trim() ||
        'Preparación fresca disponible en la carta del día.',
      price: parsedPrice,
      category: newItemCategory,
      tag: newItemTag.trim() || undefined,
      stock: parsedStock,
      available: parsedStock > 0,
    };

    setConfig((current) => ({
      ...current,
      items: [...current.items, newItem],
    }));

    setNewItemName('');
    setNewItemPrice('5.5');
    setNewItemStock('10');
    setNewItemTag('');
    setNewItemDesc('');
  };

  const handleDeleteCatalogItem = (itemId: string) => {
    setConfig((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
    setCart((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const rewardOptions = {
    free_drink: { points: Math.max(250, config.loyalty.rewardGoal), title: 'Una bebida natural gratis' },
    second_tigrillo_half: { points: 300, title: '50% de descuento en tu segundo tigrillo' },
  } as const;
  const selectedRewardCost = rewardOptions[selectedReward].points;
  // Reservar puntos de pedidos pendientes evita canjear el mismo saldo dos veces.
  const reservedPoints = orders
    .filter((order) => order.status === 'pending_kitchen')
    .reduce((total, order) => total + order.redeemedPoints, 0);
  const availablePoints = Math.max(0, customerPoints - reservedPoints);
  // Los puntos del pedido actual no se pueden usar para canjearlo antes de confirmarse.
  const rewardUnlocked = availablePoints >= selectedRewardCost;
  const freeDrinkCandidate = cartItems
    .filter(({ item }) => item.category.toLowerCase().includes('bebida'))
    .sort((a, b) => a.item.price - b.item.price)[0];
  const tigrilloCandidate = cartItems.find(
    ({ item, quantity }) => quantity >= 2 && /(tigrillo|verde tradicional)/i.test(item.name)
  );
  const rewardEligibleInCart = selectedReward === 'free_drink'
    ? Boolean(freeDrinkCandidate)
    : Boolean(tigrilloCandidate);
  const rewardDiscountValue = selectedReward === 'free_drink'
    ? (freeDrinkCandidate?.item.price ?? 0)
    : (tigrilloCandidate?.item.price ?? 0) / 2;
  const rewardGoal = selectedRewardCost;
  // El cliente puede seleccionar el cupón cuando ya tiene puntos; el descuento
  // aparece automáticamente al incluir en el carrito el producto que exige la recompensa.
  const canSelectReward = rewardUnlocked;
  const canApplyReward = rewardUnlocked && rewardEligibleInCart && subtotal > 0;
  const discountAmount = canApplyReward && redeemReward ? Math.min(subtotal, rewardDiscountValue) : 0;
  const totalToPay = Math.max(0, subtotal - discountAmount);
  const earnedPoints = Math.floor(totalToPay * config.loyalty.pointsPerDollar);
  const pointsAfterOrder = Math.max(0, availablePoints - (canApplyReward && redeemReward ? selectedRewardCost : 0)) + earnedPoints;
  const progressWidth = Math.min(100, (pointsAfterOrder / rewardGoal) * 100);

  const buildOrderWhatsappUrl = (order: KitchenOrder) => {
    const phone = config.whatsappPhone.replace(/\D/g, '');
    const orderLines = order.lines.map(
      (line) => `• ${line.quantity} x ${line.name} — ${money(line.unitPrice * line.quantity)}`
    );
    const message = [
      `Hola ${config.brandName}, pedido confirmado en cocina (${order.id.slice(-4).toUpperCase()}) para ${order.customerName}:`,
      ...orderLines,
      `Subtotal: ${money(order.subtotalUsd)}`,
      ...(order.discountUsd > 0 ? [`Cupón aplicado: ${order.rewardTitle ?? 'Recompensa de fidelidad'} (-${money(order.discountUsd)}) · ${order.redeemedPoints} puntos canjeados`] : []),
      `Total: ${money(order.totalUsd)}`,
      `Puntos ganados: +${order.earnedPoints}`,
    ].join('\n');

    return phone.length >= 8
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  const changeQuantity = (itemId: string, change: number) => {
    const target = config.items.find((entry) => entry.id === itemId);
    if (!target) return;
    if (change > 0 && (!target.available || target.stock <= 0)) {
      setStatusNotice({
        type: 'error',
        text: `"${target.name}" no tiene stock disponible en este momento.`,
      });
      return;
    }

    setStatusNotice(null);
    setCart((prev) => {
      const currentQty = prev[itemId] ?? 0;
      const nextQuantity = Math.min(target.stock, currentQty + change);
      const next = { ...prev };
      if (nextQuantity <= 0) delete next[itemId];
      else next[itemId] = nextQuantity;
      return next;
    });
  };

  const handleSendToKitchen = () => {
    if (cartItems.length === 0) return;
    if (redeemReward && (!rewardUnlocked || !rewardEligibleInCart)) {
      setStatusNotice({
        type: 'error',
        text: !rewardUnlocked
          ? `No tienes puntos suficientes para canjear esta recompensa. Te faltan ${Math.max(0, selectedRewardCost - availablePoints)} puntos.`
          : selectedReward === 'free_drink'
            ? 'Para aplicar el cupón de bebida gratis, agrega una bebida natural al pedido.'
            : 'Para aplicar el cupón, agrega al menos dos unidades del Verde Tradicional.',
      });
      return;
    }

    const activeClientName = customerName.trim() || config.defaultCustomerName;
    const didRedeem = canApplyReward && redeemReward;

    const createdOrder: KitchenOrder = {
      id: `ord-${Date.now()}`,
      createdAt: nowTimeLabel(),
      customerName: activeClientName,
      lines: cartItems.map(({ item, quantity }) => ({
        itemId: item.id,
        name: item.name,
        quantity,
        unitPrice: item.price,
      })),
      itemCount,
      subtotalUsd: subtotal,
      discountUsd: discountAmount,
      totalUsd: totalToPay,
      earnedPoints,
      redeemedPoints: didRedeem ? selectedRewardCost : 0,
      rewardTitle: didRedeem ? rewardOptions[selectedReward].title : undefined,
      status: 'pending_kitchen',
      whatsappSent: false,
    };

    setOrders((prev) => [createdOrder, ...prev]);
    setRedeemReward(false);
    setSelectedReward('free_drink');
    setCart({});
    setCartOpen(false);
    setStatusNotice({
      type: 'info',
      text: `Pedido enviado a Cocina (${money(totalToPay)}). Debe confirmarse en Cocina según stock antes de enviarse a WhatsApp.`,
    });
  };

  const getStockIssuesForOrder = (order: KitchenOrder): string[] => {
    const issues: string[] = [];
    for (const line of order.lines) {
      const catalogEntry = config.items.find((i) => i.id === line.itemId);
      if (!catalogEntry || !catalogEntry.available) {
        issues.push(`${line.name} no está disponible`);
      } else if (catalogEntry.stock < line.quantity) {
        issues.push(
          `${line.name}: solicita ${line.quantity}, stock disponible ${catalogEntry.stock}`
        );
      }
    }
    return issues;
  };

  const handleConfirmInKitchen = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'confirmed_kitchen') return;

    const stockIssues = getStockIssuesForOrder(target);
    if (stockIssues.length > 0) {
      setStatusNotice({
        type: 'error',
        text: `No se puede confirmar en cocina por stock insuficiente: ${stockIssues.join('; ')}.`,
      });
      return;
    }

    // Descontar stock de cada ítem confirmado
    setConfig((current) => ({
      ...current,
      items: current.items.map((item) => {
        const line = target.lines.find((l) => l.itemId === item.id);
        if (!line) return item;
        const remainingStock = Math.max(0, item.stock - line.quantity);
        return {
          ...item,
          stock: remainingStock,
          available: remainingStock > 0 ? item.available : false,
        };
      }),
    }));

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'confirmed_kitchen' } : o))
    );

    // Asignar consumo, visita, puntos y movimientos automáticamente en tiempo real
    const netDelta = target.earnedPoints - target.redeemedPoints;
    const nextPoints = Math.max(0, customerPoints + netDelta);
    const nextVisits = customerVisits + 1;
    const nextSpend = Number((totalSpend + target.totalUsd).toFixed(2));
    const becomesFrequent =
      nextVisits >= Math.max(1, config.loyalty.frequentVisitsThreshold) ||
      nextSpend >= Math.max(0, config.loyalty.frequentSpendThreshold) ||
      nextPoints >= Math.max(1, config.loyalty.rewardGoal);

    const newEntries: PointTransaction[] = [
      {
        id: `tx-${target.id}-1`,
        createdAt: nowTimeLabel(),
        label: `Cocina confirmada #${target.id.slice(-4).toUpperCase()} (${target.customerName}) · ${money(target.totalUsd)}`,
        pointsDelta: target.earnedPoints,
        amountUsd: target.totalUsd,
        kind: 'purchase',
      },
      ...(target.redeemedPoints > 0
        ? [
            {
              id: `tx-${target.id}-2`,
              createdAt: nowTimeLabel(),
              label: `Cupón aplicado: ${target.rewardTitle ?? 'Recompensa de fidelidad'} · ${target.redeemedPoints} pts · descuento ${money(target.discountUsd)}`, 
              pointsDelta: -target.redeemedPoints,
              amountUsd: 0,
              kind: 'redeem' as const,
            },
          ]
        : []),
    ];

    setCustomerPoints(nextPoints);
    setCustomerVisits(nextVisits);
    setTotalSpend(nextSpend);
    setTransactions((prev) => [...newEntries, ...prev]);

    setStatusNotice({
      type: 'info',
      text: `Orden #${target.id.slice(-4).toUpperCase()} confirmada en cocina y stock descontado. Consumo ${money(nextSpend)}, ${nextPoints} pts · ${becomesFrequent ? 'Cliente Frecuente' : 'Cliente Nuevo'}. Ya puedes enviarla a WhatsApp.`,
    });
  };

  const handleSendConfirmedOrderWhatsapp = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status !== 'confirmed_kitchen') return;

    const url = buildOrderWhatsappUrl(target);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, whatsappSent: true } : o))
    );
    window.open(url, '_blank', 'noopener,noreferrer');
    setStatusNotice({
      type: 'info',
      text: `Orden #${target.id.slice(-4).toUpperCase()} enviada a WhatsApp.`,
    });
  };

  const resetPointsFromZero = () => {
    setCustomerPoints(0);
    setCustomerVisits(0);
    setTotalSpend(0);
    setTransactions([]);
    setOrders([]);
    setRedeemReward(false);
    setSelectedReward('free_drink');
    setCart({});
    setCartOpen(false);
    setStatusNotice({
      type: 'info',
      text: 'Órdenes de cocina, puntos, visitas y consumo reiniciados a 0.',
    });
    setSelectedCategory('Todos');
    setSearchTerm('');
  };

  const renderCategoryIcon = (category: string) => {
    const lower = category.toLowerCase();
    if (lower.includes('bebida') || lower.includes('infus') || lower.includes('jugo')) {
      return <Coffee size={20} />;
    }
    return <UtensilsCrossed size={20} />;
  };

  const pendingKitchenCount = orders.filter((o) => o.status === 'pending_kitchen').length;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FBF5EC] pb-28 text-[#10291A] selection:bg-[#C88A1E]/30 selection:text-[#10291A]">
      <BrandWatermarkPattern accentColor={activeAccent} />

      <style>{`
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .card-in { animation: cardIn .35s ease-out both; }
        .font-editorial { font-family: 'Playfair Display', Georgia, 'Times New Roman', serif; }
        .hide-scrollbar { scrollbar-width: none; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        button, input, select { -webkit-tap-highlight-color: transparent; }
      `}</style>

      {/* Barra superior */}
      <header className="sticky top-0 z-40 border-b border-[#D8C8AE] bg-[#0F2618]/95 text-white shadow-[0_8px_28px_rgba(15,38,24,0.2)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogoBadge
              brandName={config.brandName}
              logoCandidates={config.logoCandidates}
              accentColor={activeAccent}
              size={46}
              onColorExtracted={handleSaveAccent}
            />
            <div className="min-w-0">
              <p className="font-editorial truncate text-sm font-bold tracking-[0.03em] text-white sm:text-base">
                {config.brandName}
              </p>
              <p className="truncate text-[10px] italic text-[#E7B85B] sm:text-xs">
                {config.taglineSmallItalic}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="flex rounded-xl border border-white/15 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setMode('client')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-bold transition sm:px-3 ${
                  mode === 'client'
                    ? 'shadow-lg'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
                style={
                  mode === 'client'
                    ? {
                        backgroundColor: activeAccent,
                        color: accentBtnText,
                        boxShadow: `0 10px 24px -6px ${activeAccent}88`,
                      }
                    : undefined
                }
              >
                <Smartphone size={14} />
                <span>{config.navCatalogLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('owner')}
                className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-bold transition sm:px-3 ${
                  mode === 'owner'
                    ? 'bg-[#C88A1E] text-white shadow-lg shadow-[#C88A1E]/25'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <SlidersHorizontal size={14} />
                <span className="hidden sm:inline">Centro de gestión</span>
                <span className="sm:hidden">Gestión</span>
                {pendingKitchenCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-300 px-1 text-[9px] font-black text-[#0F2618]">
                    {pendingKitchenCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-30 border-b border-[#E2C58E] bg-[#FBF2E1] px-4 py-2 text-center text-[10px] font-semibold text-[#725018] sm:text-xs">
        DEMOSTRACIÓN · Los datos se guardan únicamente en este navegador. No hay sincronización entre dispositivos ni acceso administrativo protegido.
      </div>

      {mode === 'client' ? (
        <main className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8 lg:px-8">
          <section className="card-in relative isolate overflow-hidden rounded-tl-[2.75rem] rounded-tr-[1.1rem] rounded-br-[2.75rem] rounded-bl-[1.1rem] border border-[#CDBE9E] bg-[#F4ECE0] text-[#10291A] shadow-[0_22px_55px_rgba(20,83,45,0.12)]">
            <div
              className="absolute inset-0 z-0"
              style={{
                background: `radial-gradient(circle at 88% 15%, #C88A1E24, transparent 42%), linear-gradient(135deg, #FCF8F2 0%, #F1E7D5 60%, #E5D7BF 100%)`,
              }}
            />
            <HeroBotanicalWatermark />

            <div className="relative z-10 grid items-stretch gap-6 p-5 sm:p-8 lg:grid-cols-[1.22fr_0.78fr] lg:gap-8 lg:p-10">
              <div className="flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#CDBE9E] bg-[#FFFDF9]/90 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#284734]">
                    <UtensilsCrossed size={13} style={{ color: activeAccent }} />
                    <span>{config.brandName}</span>
                    <span className="text-[#C88A1E]">·</span>
                    <span className="italic font-semibold text-[#A87113]">
                      {config.taglineSmallItalic}
                    </span>
                  </div>

                  <h1 className="font-editorial mt-5 max-w-2xl text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-[#0E2417] sm:text-5xl lg:text-[3.35rem]">
                    {config.heroTitleTop}{' '}
                    <span
                      className="block italic font-semibold"
                      style={{ color: activeAccent }}
                    >
                      {config.heroTitleAccent}
                    </span>
                  </h1>

                  <p className="mt-4 max-w-xl text-sm leading-6 text-[#355241] sm:text-base">
                    {config.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#carta"
                    className="inline-flex items-center gap-2 rounded-tl-xl rounded-tr-sm rounded-br-xl rounded-bl-sm px-5 py-3 text-xs font-extrabold shadow-[0_10px_22px_rgba(20,83,45,0.22)] transition hover:-translate-y-0.5"
                    style={{
                      backgroundColor: activeAccent,
                      color: accentBtnText,
                    }}
                  >
                    {config.heroCtaLabel} <ChevronRight size={16} />
                  </a>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF9]/80 px-3 py-1.5 text-xs font-semibold text-[#284734]">
                    <MapPin size={13} style={{ color: '#C88A1E' }} />
                    {config.locationBadge}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#C88A1E]/35 bg-[#FFFDF9]/90 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  style={{ color: activeAccent }}
                >
                  <UtensilsCrossed size={13} className="text-[#C88A1E]" /> {config.eyebrowBadge}
                </div>

                <div className="flex flex-1 flex-col justify-between rounded-[1.6rem] border border-[#CDBE9E] bg-[#FFFDF9]/85 p-3.5 shadow-xs backdrop-blur-xs sm:p-4">
                  <BrandLogoBadge
                    brandName={config.brandName}
                    logoCandidates={config.logoCandidates}
                    accentColor={activeAccent}
                    shape="banner"
                    onColorExtracted={handleSaveAccent}
                  />

                  <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#DFD2BC] pt-3 text-center">
                    <div className="flex flex-col items-center gap-1 px-1">
                      <UtensilsCrossed size={14} style={{ color: activeAccent }} />
                      <span className="text-[10px] font-bold leading-tight text-[#10291A]">
                        {config.pillarOne}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1 border-x border-[#DFD2BC] px-1">
                      <ShoppingBag size={14} className="text-[#C88A1E]" />
                      <span className="text-[10px] font-bold leading-tight text-[#10291A]">
                        {config.pillarTwo}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1 px-1">
                      <Award size={14} style={{ color: activeAccent }} />
                      <span className="text-[10px] font-bold leading-tight text-[#10291A]">
                        {config.pillarThree}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-7 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="relative overflow-hidden rounded-[1.75rem] border border-[#244632] bg-[#0F2618]/95 p-5 text-white shadow-[0_18px_40px_rgba(15,38,24,0.16)] sm:p-6">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full blur-3xl"
                style={{ backgroundColor: '#C88A1E33' }}
              />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E7B85B]/30 bg-[#E7B85B]/10 text-[#E7B85B]">
                      <Award size={23} />
                    </div>
                    <div>
                      <SectionEyebrow accentColor="#E7B85B">Beneficios para ti</SectionEyebrow>
                      <h2 className="font-editorial text-lg font-bold tracking-tight sm:text-xl">
                        Club de Comensales Frecuentes
                      </h2>
                      <p className="mt-1 text-xs text-[#C6D8CD]">
                        Acumula{' '}
                        <strong className="text-[#F3CE7E]">
                          {config.loyalty.pointsPerDollar} puntos
                        </strong>{' '}
                        por cada dólar efectivamente pagado y confirmado en cocina.
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      projectedIsFrequent
                        ? 'bg-[#E7B85B] text-[#0F2618]'
                        : 'border border-white/15 bg-white/10 text-[#F3CE7E]'
                    }`}
                  >
                    {projectedIsFrequent ? 'Cliente Frecuente' : 'Cliente Nuevo'} ·{' '}
                    {projectedVisits} {projectedVisits === 1 ? 'visita' : 'visitas'}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B7CBBF]">
                      {config.clientLabel}: {customerName || config.defaultCustomerName} · Consumo:{' '}
                      {money(projectedSpend)}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                        {pointsAfterOrder}
                      </span>
                      <span className="text-sm font-bold text-[#E7B85B]">puntos</span>
                      {earnedPoints > 0 && (
                        <span className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                          +{earnedPoints} en este pedido
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B7CBBF]">
                      Meta de recompensa
                    </p>
                    <p className="mt-1 text-xl font-black text-[#F3CE7E]">
                      {selectedRewardCost} pts
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10 p-[2px]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progressWidth}%`,
                      background: `linear-gradient(90deg, ${activeAccent} 0%, #C88A1E 60%, #E7B85B 100%)`,
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#B7CBBF]">
                  <span>
                    {rewardUnlocked
                      ? '¡Recompensa desbloqueada!'
                      : `Te faltan ${Math.max(0, selectedRewardCost - availablePoints)} puntos para tu recompensa`}
                  </span>
                  <span>{Math.round(progressWidth)}% completado</span>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => { setSelectedReward('free_drink'); setRedeemReward(false); }}
                    className={`rounded-2xl border p-3 text-left transition ${selectedReward === 'free_drink' ? 'border-[#E7B85B] bg-[#E7B85B]/15 ring-1 ring-[#E7B85B]/50' : 'border-white/15 bg-white/5 hover:bg-white/10'}`}
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#E7B85B]">{rewardOptions.free_drink.points} puntos</p>
                    <p className="mt-1 text-xs font-bold text-white">Una bebida natural gratis</p>
                    <p className="mt-1 text-[10px] text-[#C6D8CD]">Se aplica a una bebida incluida en tu pedido.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedReward('second_tigrillo_half'); setRedeemReward(false); }}
                    className={`rounded-2xl border p-3 text-left transition ${selectedReward === 'second_tigrillo_half' ? 'border-[#E7B85B] bg-[#E7B85B]/15 ring-1 ring-[#E7B85B]/50' : 'border-white/15 bg-white/5 hover:bg-white/10'}`}
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#E7B85B]">300 puntos</p>
                    <p className="mt-1 text-xs font-bold text-white">50% en tu segundo tigrillo</p>
                    <p className="mt-1 text-[10px] text-[#C6D8CD]">Debes incluir dos unidades del Verde Tradicional.</p>
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7B85B]/25 bg-[#E7B85B]/[0.08] p-3">
                  <div className="flex items-center gap-2">
                    <Gift size={17} className="shrink-0 text-[#E7B85B]" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#E7B85B]">Beneficio seleccionado</p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{rewardOptions[selectedReward].title}</p>
                      <p className="mt-0.5 text-[10px] text-[#C6D8CD]">
                        {!rewardUnlocked ? `Te faltan ${selectedRewardCost - availablePoints} puntos.` : !rewardEligibleInCart ? (selectedReward === 'free_drink' ? 'Cupón disponible. Agrega una bebida natural y el descuento se aplicará automáticamente.' : 'Cupón disponible. Agrega dos Verde Tradicional y el descuento se aplicará automáticamente.') : redeemReward ? 'Cupón seleccionado: descuento aplicado al total.' : 'Ya puedes canjearlo en este pedido.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canSelectReward}
                    onClick={() => setRedeemReward((current) => !current)}
                    className={`rounded-xl px-4 py-2.5 text-[10px] font-extrabold transition ${
                      redeemReward
                        ? 'bg-emerald-500 text-[#0F2618] hover:bg-emerald-400'
                        : canSelectReward
                          ? 'bg-[#E7B85B] text-[#0F2618] shadow-lg hover:-translate-y-0.5'
                          : 'cursor-not-allowed bg-white/10 text-white/35'
                    }`}
                  >
                    {redeemReward ? (canApplyReward ? 'Cupón aplicado' : 'Cupón seleccionado') : 'Canjear recompensa'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[1.75rem] border border-[#D8C8AE] bg-[#FFFDF9]/95 p-5 shadow-[0_12px_32px_rgba(16,41,26,0.08)] backdrop-blur-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${activeAccent}1A`, color: activeAccent }}
                    >
                      <MessageCircle size={19} />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#10291A]">Pedido a cocina → WhatsApp</p>
                      <p className="text-[10px] text-[#5B7264]">
                        Primero se confirma stock en cocina
                      </p>
                    </div>
                  </div>
                  {itemCount > 0 && (
                    <span className="rounded-full bg-[#F7E9CE] px-2.5 py-1 text-[10px] font-extrabold text-[#9A6710]">
                      {itemCount} {itemCount === 1 ? 'ítem' : 'ítems'}
                    </span>
                  )}
                </div>

                <label className="mt-3 block">
                  <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-[#5B7264]">
                    Nombre del {config.clientLabel.toLowerCase()}
                  </span>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={config.defaultCustomerName}
                    className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/70 px-3 py-2 text-xs font-semibold text-[#10291A] outline-none focus:border-[#14532D]"
                  />
                </label>

                <div className="mt-3 max-h-36 space-y-2 overflow-y-auto pr-1">
                  {cartItems.length > 0 ? (
                    cartItems.map(({ item, quantity }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E7DCC8] bg-[#FBF5EC]/80 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-[#10291A]">
                            {quantity} × {item.name}
                          </p>
                        </div>
                        <span
                          className="shrink-0 font-black"
                          style={{ color: activeAccent }}
                        >
                          {money(item.price * quantity)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#D8C8AE] bg-[#FBF5EC]/55 px-3 py-5 text-center text-[11px] text-[#5B7264]">
                      Agrega platos o bebidas de la carta para enviarlos a cocina y luego a WhatsApp.
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 border-t border-[#E7DCC8] pt-3.5">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#5B7264]">Total estimado</span>
                  <span className="text-base font-black text-[#10291A]">{money(totalToPay)}</span>
                </div>

                {cartItems.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="rounded-xl border border-[#D8C8AE] bg-[#FBF5EC] px-3 py-2.5 text-[11px] font-extrabold text-[#10291A] transition hover:bg-[#EFE3CE]"
                    >
                      Revisar
                    </button>
                    <button
                      type="button"
                      onClick={handleSendToKitchen}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[11px] font-extrabold shadow-md transition hover:opacity-95"
                      style={{ backgroundColor: activeAccent, color: accentBtnText }}
                    >
                      <ChefHat size={13} /> Enviar a cocina
                    </button>
                  </div>
                ) : (
                  <a
                    href="#carta"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F2618] px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:opacity-95"
                  >
                    Elegir de la carta <ChevronRight size={14} />
                  </a>
                )}
              </div>
            </div>
          </section>

          <section id="carta" className="scroll-mt-28 pt-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SectionEyebrow accentColor={activeAccent}>{config.catalogEyebrow}</SectionEyebrow>
                <h2 className="font-editorial text-3xl font-bold tracking-[-0.02em] text-[#10291A] sm:text-4xl">
                  {config.catalogHeading}
                </h2>
                <p className="mt-1 text-xs text-[#5B7264] sm:text-sm">{config.catalogSubtitle}</p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#788C80]"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar plato o bebida..."
                  className="w-full rounded-xl border border-[#D8C8AE] bg-[#FFFDF9] py-3 pl-11 pr-4 text-xs font-medium text-[#10291A] outline-none transition placeholder:text-[#8A9C91] focus:border-[#14532D] focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>
            </div>

            <div className="hide-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
              {config.categories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    type="button"
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`shrink-0 rounded-full border px-4 py-2.5 text-[11px] font-extrabold transition ${
                      isSelected
                        ? 'shadow-lg'
                        : 'border-[#D8C8AE] bg-[#FFFDF9]/90 text-[#435D4E] hover:border-[#14532D] hover:text-[#10291A]'
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: activeAccent,
                            borderColor: activeAccent,
                            color: accentBtnText,
                            boxShadow: `0 10px 24px -8px ${activeAccent}66`,
                          }
                        : undefined
                    }
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item, index) => {
                const quantity = cart[item.id] ?? 0;
                const points = Math.floor(item.price * config.loyalty.pointsPerDollar);
                const hasStock = item.available && item.stock > 0;
                return (
                  <article
                    key={item.id}
                    className={`card-in group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[1.5rem] border bg-[#FFFDF9]/95 p-4 shadow-[0_5px_22px_rgba(16,41,26,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(16,41,26,0.12)] ${
                      hasStock ? 'border-[#E2D6C1]' : 'border-[#E2D6C1] opacity-65'
                    }`}
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    <div
                      className="absolute -right-9 -top-10 h-28 w-28 rounded-full transition duration-500 group-hover:scale-125"
                      style={{ backgroundColor: '#C88A1E1A' }}
                    />
                    <div className="relative flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1A3C27] to-[#0D2115] text-[#E7B85B] shadow-md">
                        {renderCategoryIcon(item.category)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.tag && (
                            <span className="rounded-full bg-[#F7E9CE] px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-[#9A6710]">
                              {item.tag}
                            </span>
                          )}
                          {!hasStock && (
                            <span className="rounded-full bg-[#FCE7E5] px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-[#B4232A]">
                              Agotado
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-black leading-5 text-[#10291A]">
                          {item.name}
                        </h3>
                      </div>
                    </div>
                    <div className="relative mt-3">
                      <p className="min-h-[36px] text-[11px] leading-[1.55] text-[#5B7264]">
                        {item.description}
                      </p>
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-xl font-black tracking-tight text-[#10291A]">
                            {money(item.price)}
                          </p>
                          <p className="mt-0.5 text-[9px] font-bold text-[#9A6710]">
                            +{points} puntos estimados
                          </p>
                        </div>
                        {hasStock &&
                          (quantity > 0 ? (
                            <div className="flex items-center gap-2 rounded-xl border border-[#E2D6C1] bg-[#FBF5EC] p-1">
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, -1)}
                                aria-label={`Quitar una unidad de ${item.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14532D] transition hover:bg-white"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-4 text-center text-xs font-black text-[#10291A]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                disabled={quantity >= item.stock}
                                onClick={() => changeQuantity(item.id, 1)}
                                aria-label={`Agregar una unidad de ${item.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg transition disabled:opacity-35"
                                style={{ backgroundColor: activeAccent, color: accentBtnText }}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => changeQuantity(item.id, 1)}
                              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2618] px-4 py-3 text-[10px] font-extrabold text-white shadow-md transition hover:-translate-y-0.5"
                            >
                              <Plus size={14} /> Agregar
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {statusNotice && (
            <div
              className={`mt-7 flex items-start gap-3 rounded-2xl border p-4 shadow-sm ${
                statusNotice.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950'
              }`}
            >
              {statusNotice.type === 'error' ? (
                <AlertTriangle className="mt-0.5 shrink-0 text-rose-700" size={20} />
              ) : (
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={20} />
              )}
              <div className="flex-1">
                <p className="text-xs font-extrabold">
                  {statusNotice.type === 'error'
                    ? 'Validación de stock'
                    : 'Actualización en tiempo real'}
                </p>
                <p className="mt-1 text-xs leading-5">{statusNotice.text}</p>
              </div>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="Cerrar mensaje"
                className="rounded-lg p-1 hover:bg-black/5"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#D8C8AE] pt-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2.5">
              <BrandLogoBadge
                brandName={config.brandName}
                logoCandidates={config.logoCandidates}
                accentColor={activeAccent}
                size={40}
              />
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-[#10291A]">
                  {config.brandName}
                </p>
                <p className="text-[10px] text-[#5B7264]">{config.taglineSmallItalic}</p>
              </div>
            </div>
            <p className="text-[10px] text-[#788C80]">
              {config.locationBadge} · {config.catalogEyebrow}
            </p>
          </div>
        </main>
      ) : (
        <main className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-7 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <SectionEyebrow accentColor={activeAccent}>Operación, cocina y fidelización</SectionEyebrow>
              <h1 className="font-editorial text-3xl font-bold tracking-[-0.02em] text-[#10291A] sm:text-4xl">
                Centro de gestión
              </h1>
              <p className="mt-1 text-xs text-[#5B7264]">
                Confirma pedidos uno a uno en cocina según stock, despacha por WhatsApp y controla reglas en tiempo real.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode('client')}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#0F2618] px-4 py-3 text-xs font-extrabold text-white transition hover:opacity-90 sm:self-auto"
            >
              <Smartphone size={15} /> {config.ownerBackToCatalogLabel}
            </button>
          </div>

          {statusNotice && (
            <div
              className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 shadow-sm ${
                statusNotice.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950'
              }`}
            >
              {statusNotice.type === 'error' ? (
                <AlertTriangle className="mt-0.5 shrink-0 text-rose-700" size={20} />
              ) : (
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={20} />
              )}
              <div className="flex-1">
                <p className="text-xs font-extrabold">
                  {statusNotice.type === 'error'
                    ? 'Stock insuficiente para confirmar'
                    : 'Sincronización en tiempo real'}
                </p>
                <p className="mt-1 text-xs leading-5">{statusNotice.text}</p>
              </div>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="Cerrar mensaje"
                className="rounded-lg p-1 hover:bg-black/5"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Panel amplio y visible de Cocina: confirmación uno a uno según stock -> WhatsApp */}
          <section className="mb-6 rounded-[1.75rem] border border-[#CDBE9E] bg-[#FFFDF9] p-5 shadow-[0_12px_34px_rgba(16,41,26,0.08)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE2D0] pb-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs"
                  style={{ backgroundColor: `${activeAccent}1A`, color: activeAccent }}
                >
                  <ChefHat size={24} />
                </div>
                <div>
                  <SectionEyebrow accentColor={activeAccent}>
                    Flujo en tiempo real · Stock → Cocina → WhatsApp
                  </SectionEyebrow>
                  <h2 className="font-editorial text-xl font-bold text-[#10291A] sm:text-2xl">
                    Panel de Cocina y Confirmación de Pedidos
                  </h2>
                  <p className="text-xs text-[#5B7264]">
                    Confirma cada pedido uno a uno verificando stock disponible; una vez confirmado, envíalo a WhatsApp.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-extrabold uppercase text-amber-900">
                  {pendingKitchenCount} por confirmar
                </span>
                <span className="rounded-full bg-[#F7E9CE] px-3 py-1.5 text-[10px] font-extrabold uppercase text-[#9A6710]">
                  {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}
                </span>
              </div>
            </div>

            <div className="mt-5 grid w-full grid-cols-1 gap-4">
              {orders.length > 0 ? (
                orders.map((order) => {
                  const isConfirmed = order.status === 'confirmed_kitchen';
                  const stockIssues = !isConfirmed ? getStockIssuesForOrder(order) : [];
                  const canConfirmStock = !isConfirmed && stockIssues.length === 0;

                  return (
                    <article
                      key={order.id}
                      className={`flex w-full flex-col justify-between rounded-2xl border p-5 transition ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-[#D8C8AE] bg-[#FBF5EC]/80'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-black text-[#10291A]">
                              Orden #{order.id.slice(-4).toUpperCase()} · {order.customerName}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#5B7264]">
                              {order.createdAt} · {order.itemCount}{' '}
                              {order.itemCount === 1 ? 'ítem' : 'ítems'} · +{order.earnedPoints} pts
                            </p>
                          </div>
                          <div className="text-right">
                            <p
                              className="text-sm font-black"
                              style={{ color: activeAccent }}
                            >
                              {money(order.totalUsd)}
                            </p>
                            <span
                              className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {isConfirmed ? 'Confirmado en cocina' : 'Pendiente en cocina'}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-3 space-y-1.5 rounded-xl border border-[#E2D6C1] bg-white/90 p-3 text-xs">
                          {order.lines.map((line) => {
                            const currentItem = config.items.find((i) => i.id === line.itemId);
                            const availableStock = currentItem ? currentItem.stock : 0;
                            return (
                              <li
                                key={`${order.id}-${line.itemId}`}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="font-bold text-[#10291A]">
                                  {line.quantity} × {line.name}
                                </span>
                                <span className="text-[10px] font-semibold text-[#5B7264]">
                                  {isConfirmed
                                    ? money(line.unitPrice * line.quantity)
                                    : `Stock actual: ${availableStock}`}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {order.redeemedPoints > 0 && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">Cupón de fidelidad aplicado</p>
                              <p className="mt-0.5 text-xs font-bold text-emerald-900">{order.rewardTitle ?? 'Recompensa de fidelidad'}</p>
                              <p className="text-[10px] text-emerald-800">Canje: {order.redeemedPoints} puntos</p>
                            </div>
                            <p className="text-sm font-black text-emerald-800">−{money(order.discountUsd)}</p>
                          </div>
                        )}

                        {stockIssues.length > 0 && (
                          <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-800">
                            Sin stock suficiente: {stockIssues.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#E2D6C1] pt-3">
                        {!isConfirmed ? (
                          <button
                            type="button"
                            disabled={!canConfirmStock}
                            onClick={() => handleConfirmInKitchen(order.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[11px] font-extrabold shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
                            style={{ backgroundColor: activeAccent, color: accentBtnText }}
                          >
                            <Check size={14} /> Confirmar en cocina
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSendConfirmedOrderWhatsapp(order.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                          >
                            <Send size={13} />
                            {order.whatsappSent ? 'Reenviar a WhatsApp' : 'Enviar a WhatsApp'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D8C8AE] bg-[#FBF5EC]/50 p-8 text-center text-xs text-[#5B7264] md:col-span-2">
                  No hay pedidos en cocina todavía. Agrega ítems en la carta y envíalos a cocina para probar la confirmación uno a uno con descuento de stock.
                </div>
              )}
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <div className="min-w-0 space-y-5">
              {/* Fidelización: solo lo estrictamente necesario + cálculo automático */}
              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7E9CE] text-[#9A6710]">
                                    <Award size={21} />
                                  </div>
                                  <div>
                                    <h2 className="text-base font-black text-[#10291A]">
                                      Fidelización y estado automático
                                    </h2>
                                    <p className="text-[10px] text-[#788C80]">
                                      Calculado automáticamente en tiempo real según pedidos confirmados y reglas
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={resetPointsFromZero}
                                  className="rounded-lg border border-[#E2C58E] bg-[#FBF2E1] px-3 py-1.5 text-[10px] font-extrabold text-[#9A6710] transition hover:bg-[#F7E9CE]"
                                >
                                  Resetear puntos a 0
                                </button>
                              </div>

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2D6C1] bg-[#FBF5EC]/80 p-3.5">
                                <div>
                                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                                    Estado automático en tiempo real
                                  </p>
                                  <p className="mt-0.5 text-xs font-bold text-[#10291A]">
                                    {isFrequentCustomer ? 'Cliente Frecuente' : 'Cliente Nuevo'} ·{' '}
                                    {customerPoints} pts · {customerVisits}{' '}
                                    {customerVisits === 1 ? 'visita' : 'visitas'} · {money(totalSpend)}
                                  </p>
                                </div>
                                <span
                                  className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
                                    isFrequentCustomer
                                      ? 'bg-[#E7B85B] text-[#0F2618]'
                                      : 'bg-[#0F2618] text-white'
                                  }`}
                                >
                                  {isFrequentCustomer ? 'Cliente Frecuente' : 'Cliente Nuevo'}
                                </span>
                              </div>

                              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className="block">
                                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                                    Visitas mínimas para Frecuente
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    value={config.loyalty.frequentVisitsThreshold}
                                    onChange={(event) =>
                                      updateLoyalty({
                                        frequentVisitsThreshold: Math.max(1, Number(event.target.value) || 1),
                                      })
                                    }
                                    className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                </label>
                                <label className="block">
                                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                                    Consumo mínimo para Frecuente ($)
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step="1"
                                    value={config.loyalty.frequentSpendThreshold}
                                    onChange={(event) =>
                                      updateLoyalty({
                                        frequentSpendThreshold: Math.max(0, Number(event.target.value) || 0),
                                      })
                                    }
                                    className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                </label>
                                <label className="block">
                                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                                    Puntos por cada $1
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    value={config.loyalty.pointsPerDollar}
                                    onChange={(event) =>
                                      updateLoyalty({
                                        pointsPerDollar: Math.max(1, Number(event.target.value) || 1),
                                      })
                                    }
                                    className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                </label>
                                <label className="block">
                                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                                    Meta de puntos
                                  </span>
                                  <input
                                    type="number"
                                    min={250}
                                    value={config.loyalty.rewardGoal}
                                    onChange={(event) =>
                                      updateLoyalty({
                                        rewardGoal: Math.max(250, Number(event.target.value) || 250),
                                      })
                                    }
                                    className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                </label>
                              </div>
                            </section>
            </div>
            <div className="min-w-0 space-y-5">
              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F7E9CE] text-[#9A6710]">
                                  <History size={19} />
                                </div>
                                <div>
                                  <h2 className="text-sm font-black text-[#10291A]">Movimientos de puntos</h2>
                                  <p className="text-[10px] text-[#788C80]">
                                    Consumo confirmado: <strong>{money(totalSpend)}</strong> · Visitas:{' '}
                                    <strong>{customerVisits}</strong>
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                                {transactions.length > 0 ? (
                                  transactions.map((tx) => (
                                    <div
                                      key={tx.id}
                                      className="flex items-center justify-between gap-2 rounded-xl border border-[#ECE2D0] bg-[#FBF5EC]/75 px-3 py-2 text-xs"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate font-bold text-[#10291A]">{tx.label}</p>
                                        <p className="text-[9px] text-[#5B7264]">{tx.createdAt}</p>
                                      </div>
                                      <span
                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                          tx.pointsDelta >= 0
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-900'
                                        }`}
                                      >
                                        {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <p className="rounded-xl border border-dashed border-[#D8C8AE] bg-[#FBF5EC]/45 px-3 py-6 text-center text-[11px] text-[#5B7264]">
                                    Sin movimientos confirmados aún. Confirma un pedido en cocina para sumar puntos.
                                  </p>
                                )}
                              </div>
                            </section>

              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                                    style={{ backgroundColor: `${activeAccent}1A`, color: activeAccent }}
                                  >
                                    <UtensilsCrossed size={21} />
                                  </div>
                                  <div>
                                    <h2 className="text-base font-black text-[#10291A]">
                                      {config.catalogHeading} y disponibilidad
                                    </h2>
                                    <p className="text-[10px] text-[#788C80]">
                                      Agrega platos, edita precios, ajusta existencias o marca agotados
                                    </p>
                                  </div>
                                </div>
                                <span className="rounded-full bg-[#F7E9CE] px-3 py-1.5 text-[10px] font-extrabold text-[#9A6710]">
                                  {config.items.length} opciones
                                </span>
                              </div>

                              <div className="mt-4 grid gap-2.5 rounded-2xl border border-[#E2D6C1] bg-[#FBF5EC]/65 p-3.5 sm:grid-cols-2">
                                <input
                                  value={newItemName}
                                  onChange={(e) => setNewItemName(e.target.value)}
                                  placeholder="Nombre del nuevo plato o bebida"
                                  className="rounded-xl border border-[#D8C8AE] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#14532D]"
                                />
                                <div className="grid grid-cols-3 gap-2">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.25"
                                    value={newItemPrice}
                                    onChange={(e) => setNewItemPrice(e.target.value)}
                                    placeholder="Precio ($)"
                                    className="rounded-xl border border-[#D8C8AE] bg-white px-2.5 py-2 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    value={newItemStock}
                                    onChange={(e) => setNewItemStock(e.target.value)}
                                    placeholder="Stock"
                                    className="rounded-xl border border-[#D8C8AE] bg-white px-2.5 py-2 text-xs font-bold outline-none focus:border-[#14532D]"
                                  />
                                  <select
                                    value={newItemCategory}
                                    onChange={(e) => setNewItemCategory(e.target.value)}
                                    className="rounded-xl border border-[#D8C8AE] bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-[#14532D]"
                                  >
                                    {config.categories
                                      .filter((c) => c !== 'Todos')
                                      .map((cat) => (
                                        <option key={cat} value={cat}>
                                          {cat}
                                        </option>
                                      ))}
                                  </select>
                                </div>
                                <input
                                  value={newItemTag}
                                  onChange={(e) => setNewItemTag(e.target.value)}
                                  placeholder="Etiqueta opcional (ej. Nuevo)"
                                  className="rounded-xl border border-[#D8C8AE] bg-white px-3 py-2 text-xs outline-none focus:border-[#14532D]"
                                />
                                <div className="flex gap-2">
                                  <input
                                    value={newItemDesc}
                                    onChange={(e) => setNewItemDesc(e.target.value)}
                                    placeholder="Descripción corta"
                                    className="min-w-0 flex-1 rounded-xl border border-[#D8C8AE] bg-white px-3 py-2 text-xs outline-none focus:border-[#14532D]"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddCatalogItem}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-sm transition hover:opacity-95"
                                    style={{ backgroundColor: activeAccent, color: accentBtnText }}
                                  >
                                    <Plus size={14} /> Añadir
                                  </button>
                                </div>
                              </div>

                              <div className="mt-4 space-y-2.5">
                                {config.items.map((item) => {
                                  const isReady = item.available && item.stock > 0;
                                  return (
                                    <div
                                      key={item.id}
                                      className="flex flex-col gap-3 rounded-2xl border border-[#E2D6C1] bg-[#FBF5EC]/70 p-3 sm:flex-row sm:items-center"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-extrabold text-[#10291A]">{item.name}</p>
                                        <p className="mt-0.5 text-[10px] text-[#5B7264]">
                                          {item.category} · +{Math.floor(item.price * config.loyalty.pointsPerDollar)}{' '}
                                          pts
                                        </p>
                                      </div>
                                      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                                        <label className="flex items-center gap-1 rounded-lg border border-[#D8C8AE] bg-white px-2 py-2">
                                          <span className="text-[10px] font-bold text-[#5B7264]">Stock</span>
                                          <input
                                            type="number"
                                            min={0}
                                            value={item.stock}
                                            aria-label={`Stock de ${item.name}`}
                                            onChange={(event) =>
                                              updateItem(item.id, {
                                                stock: Math.max(0, Math.floor(Number(event.target.value) || 0)),
                                              })
                                            }
                                            className="w-12 bg-transparent text-xs font-black text-[#10291A] outline-none"
                                          />
                                        </label>
                                        <label className="flex items-center gap-1 rounded-lg border border-[#D8C8AE] bg-white px-2 py-2">
                                          <span className="text-[10px] font-bold text-[#5B7264]">$</span>
                                          <input
                                            type="number"
                                            min={0}
                                            step="0.25"
                                            value={item.price}
                                            aria-label={`Precio de ${item.name}`}
                                            onChange={(event) =>
                                              updateItem(item.id, {
                                                price: Math.max(0, Number(event.target.value) || 0),
                                              })
                                            }
                                            className="w-14 bg-transparent text-xs font-black text-[#10291A] outline-none"
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          onClick={() => updateItem(item.id, { available: !item.available })}
                                          className={`min-w-[96px] rounded-lg px-3 py-2 text-[10px] font-extrabold transition ${
                                            isReady
                                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                          }`}
                                        >
                                          {isReady ? 'Disponible' : 'Agotado'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteCatalogItem(item.id)}
                                          aria-label={`Eliminar ${item.name}`}
                                          className="rounded-lg border border-[#D8C8AE] bg-white p-2 text-[#5B7264] transition hover:border-rose-200 hover:text-[#B91C24]"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </section>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2C58E] bg-[#FBF2E1] p-4">
            <div className="flex flex-1 items-center justify-between gap-3 text-[#14532D]">
              <div className="flex items-center gap-2">
                <Database size={17} className="shrink-0 text-[#C88A1E]" />
                <p className="text-[10px] font-semibold">
                  Demo comercial local de AbbaMend. Los cambios se conservan en este navegador; la sincronización multiusuario y los permisos protegidos se implementarán en la versión contratada.
                </p>
              </div>
              <AbbaMendLogoBadge />
            </div>
            <button
              type="button"
              onClick={resetPointsFromZero}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8B472] bg-white/85 px-3 py-2 text-[10px] font-extrabold text-[#14532D] transition hover:bg-white"
            >
              <Info size={13} /> Reiniciar todo a 0
            </button>
          </div>
        </main>
      )}

      {mode === 'client' && itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D8C8AE] bg-[#FFFDF9]/95 px-3 py-3 shadow-[0_-12px_38px_rgba(16,41,26,0.13)] backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0F2618] text-[#E7B85B]">
                <ShoppingBag size={19} />
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#FFFDF9] px-1 text-[9px] font-black"
                  style={{ backgroundColor: activeAccent, color: accentBtnText }}
                >
                  {itemCount}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B7264]">
                  Tu pedido
                </p>
                <p className="truncate text-lg font-black text-[#10291A]">{money(totalToPay)}</p>
              </div>
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-bold text-[#14532D]">
                +{earnedPoints} puntos estimados
              </p>
              {discountAmount > 0 && (
                <p className="text-[9px] text-[#5B7264]">Recompensa aplicada</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-[11px] font-extrabold shadow-lg transition hover:-translate-y-0.5 sm:px-6"
              style={{ backgroundColor: activeAccent, color: accentBtnText }}
            >
              Revisar pedido <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#09170F]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCartOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="card-in max-h-[92vh] w-full max-w-xl overflow-hidden rounded-t-[2rem] bg-[#FFFDF9] shadow-2xl sm:rounded-[2rem]"
          >
            <div className="flex items-center justify-between border-b border-[#D8C8AE] bg-[#0F2618] px-5 py-4 text-white sm:px-6">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-[#E7B85B]">
                  {config.brandName}
                </p>
                <h2 id="cart-title" className="mt-0.5 text-lg font-black">
                  Tu pedido
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Cerrar carrito"
                className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[55vh] space-y-3 overflow-y-auto p-5 sm:p-6">
              <label className="block">
                <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-[#5B7264]">
                  Nombre del {config.clientLabel.toLowerCase()}
                </span>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={config.defaultCustomerName}
                  className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/70 px-3.5 py-2.5 text-xs font-semibold text-[#10291A] outline-none focus:border-[#14532D]"
                />
              </label>

              {cartItems.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#E2D6C1] bg-white p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F2618] text-[#E7B85B]">
                    {renderCategoryIcon(item.category)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#10291A]">{item.name}</p>
                    <p className="mt-1 text-[10px] text-[#5B7264]">
                      {money(item.price)} por unidad
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-[#FBF5EC] p-1">
                    <button
                      type="button"
                      aria-label="Restar"
                      onClick={() => changeQuantity(item.id, -1)}
                      className="rounded-lg p-1.5 text-[#14532D] hover:bg-white"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-5 text-center text-xs font-black text-[#10291A]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Sumar"
                      disabled={quantity >= item.stock}
                      onClick={() => changeQuantity(item.id, 1)}
                      className="rounded-lg p-1.5 hover:bg-white disabled:opacity-35"
                      style={{ color: activeAccent }}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <p className="w-20 text-right text-xs font-black text-[#10291A]">
                    {money(item.price * quantity)}
                  </p>
                </div>
              ))}
              {cartItems.length === 0 && (
                <p className="py-8 text-center text-xs text-[#5B7264]">Tu carrito está vacío.</p>
              )}
            </div>
            <div className="border-t border-[#D8C8AE] bg-[#FBF5EC] p-5 sm:p-6">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#5B7264]">
                  <span>Subtotal</span>
                  <span>{money(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>Recompensa aplicada</span>
                    <span>-{money(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#D8C8AE] pt-3 text-base font-black text-[#10291A]">
                  <span>Total</span>
                  <span>{money(totalToPay)}</span>
                </div>
                <p className="text-[10px] font-bold text-[#14532D]">
                  Al confirmar en cocina sumarías +{earnedPoints} puntos (total: {pointsAfterOrder}{' '}
                  pts) y podrás enviarlo a WhatsApp.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCart({});
                    setRedeemReward(false);
                  }}
                  className="flex items-center justify-center rounded-xl border border-[#D8C8AE] bg-white px-4 py-3 text-[#5B7264] transition hover:border-rose-200 hover:text-[#B91C24]"
                  aria-label="Vaciar carrito"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="button"
                  disabled={cartItems.length === 0}
                  onClick={handleSendToKitchen}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ backgroundColor: activeAccent, color: accentBtnText }}
                >
                  <ChefHat size={15} /> Enviar a cocina
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
