import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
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
type TierMode = 'auto' | 'frequent' | 'new';
type OrderStatus = 'pending' | 'confirmed';

interface CatalogItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  tag?: string;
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
  kind: 'purchase' | 'redeem' | 'manual' | 'reset';
}

interface ConsumptionOrder {
  id: string;
  createdAt: string;
  customerName: string;
  itemsSummary: string;
  itemCount: number;
  amountUsd: number;
  earnedPoints: number;
  redeemedPoints: number;
  status: OrderStatus;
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

interface RealtimeSyncAdapter {
  enabled: boolean;
  providerLabel: string;
  onSyncSnapshot?: (payload: {
    items?: CatalogItem[];
    loyalty?: LoyaltySettings;
    orders?: ConsumptionOrder[];
    customerPoints?: number;
    customerVisits?: number;
    totalSpend?: number;
  }) => void;
}

const STORAGE_COLOR_KEY = 'verde_para_empezar_color_v1';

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
    'Preparaciones frescas del día con ingredientes seleccionados. Consulta disponibilidad y acumula puntos en cada visita.',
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
    rewardGoal: 100,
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
      available: true,
    },
    {
      id: 'vpe-4',
      name: 'Jugo Natural o Infusión Fresca',
      description:
        'Bebida natural recién preparada para acompañar tus comidas a cualquier hora.',
      price: 2.5,
      category: 'Bebidas naturales',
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

export default function App({
  realtimeAdapter,
}: {
  realtimeAdapter?: RealtimeSyncAdapter;
}) {
  const [config, setConfig] = useState<BrandConfig>(VERDE_PARA_EMPEZAR_CONFIG);
  const [accentColor, setAccentColor] = useState<string>(
    () => readStorage(STORAGE_COLOR_KEY) || VERDE_PARA_EMPEZAR_CONFIG.defaultAccentColor
  );
  const [mode, setMode] = useState<ViewMode>('client');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState<string>(
    VERDE_PARA_EMPEZAR_CONFIG.defaultCustomerName
  );
  const [customerPoints, setCustomerPoints] = useState<number>(0);
  const [customerVisits, setCustomerVisits] = useState<number>(0);
  const [totalSpend, setTotalSpend] = useState<number>(0);
  const [tierOverride, setTierOverride] = useState<TierMode>('auto');
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [orders, setOrders] = useState<ConsumptionOrder[]>([]);
  const [redeemReward, setRedeemReward] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('5.5');
  const [newItemCategory, setNewItemCategory] = useState<string>('Desayunos y verdes');
  const [newItemTag, setNewItemTag] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');

  const activeAccent = accentColor || config.defaultAccentColor;
  const accentBtnText = getContrastTextColor(activeAccent);

  useEffect(() => {
    if (!realtimeAdapter?.enabled || !realtimeAdapter.onSyncSnapshot) return;

    realtimeAdapter.onSyncSnapshot({
      items: config.items,
      loyalty: config.loyalty,
      orders,
      customerPoints,
      customerVisits,
      totalSpend,
    });
  }, [
    realtimeAdapter,
    config.items,
    config.loyalty,
    orders,
    customerPoints,
    customerVisits,
    totalSpend,
  ]);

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
      items: current.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)),
    }));

    if (updates.available === false) {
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
      available: true,
    };

    setConfig((current) => ({
      ...current,
      items: [...current.items, newItem],
    }));

    setNewItemName('');
    setNewItemPrice('5.5');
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
          return item && quantity > 0 && item.available ? { item, quantity } : null;
        })
        .filter((entry): entry is { item: CatalogItem; quantity: number } => entry !== null),
    [cart, config.items]
  );

  const itemCount = cartItems.reduce((total, entry) => total + entry.quantity, 0);
  const subtotal = cartItems.reduce((total, entry) => total + entry.item.price * entry.quantity, 0);
  const earnedPoints = Math.floor(subtotal * config.loyalty.pointsPerDollar);
  const projectedPoints = customerPoints + earnedPoints;
  const projectedVisits = customerVisits + (itemCount > 0 ? 1 : 0);
  const projectedSpend = Number((totalSpend + subtotal).toFixed(2));

  const isFrequentCustomer = useMemo(() => {
    if (tierOverride === 'frequent') return true;
    if (tierOverride === 'new') return false;

    const meetsVisits = projectedVisits >= Math.max(1, config.loyalty.frequentVisitsThreshold);
    const meetsSpend = projectedSpend >= Math.max(0, config.loyalty.frequentSpendThreshold);
    const meetsPoints = projectedPoints >= Math.max(1, config.loyalty.rewardGoal);

    return meetsVisits || meetsSpend || meetsPoints;
  }, [
    tierOverride,
    projectedVisits,
    config.loyalty.frequentVisitsThreshold,
    projectedSpend,
    config.loyalty.frequentSpendThreshold,
    projectedPoints,
    config.loyalty.rewardGoal,
  ]);

  const rewardGoal = Math.max(1, config.loyalty.rewardGoal);
  const rewardUnlocked = projectedPoints >= rewardGoal;
  const progressWidth = Math.min(100, (projectedPoints / rewardGoal) * 100);
  const discountAmount =
    rewardUnlocked && redeemReward ? Math.min(subtotal, config.loyalty.rewardDiscount) : 0;
  const totalToPay = Math.max(0, subtotal - discountAmount);
  const pointsAfterOrder =
    rewardUnlocked && redeemReward ? projectedPoints - rewardGoal : projectedPoints;

  const buildWhatsappUrl = (activeClientName: string) => {
    const phone = config.whatsappPhone.replace(/\D/g, '');
    const orderLines = cartItems.map(
      ({ item, quantity }) => `• ${quantity} x ${item.name} — ${money(item.price * quantity)}`
    );
    const message = [
      `Hola ${config.brandName}, soy ${activeClientName} y quisiera realizar este pedido:`,
      ...orderLines,
      `Subtotal: ${money(subtotal)}`,
      ...(discountAmount > 0 ? [`Recompensa aplicada: -${money(discountAmount)}`] : []),
      `Total: ${money(totalToPay)}`,
      `Puntos estimados: +${earnedPoints}`,
      `Saldo proyectado: ${pointsAfterOrder} pts`,
    ].join('\n');

    return phone.length >= 8
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  const changeQuantity = (itemId: string, change: number) => {
    const target = config.items.find((entry) => entry.id === itemId);
    if (change > 0 && target && !target.available) return;

    setOrderMessage('');
    setCart((prev) => {
      const nextQuantity = (prev[itemId] ?? 0) + change;
      const next = { ...prev };
      if (nextQuantity <= 0) delete next[itemId];
      else next[itemId] = nextQuantity;
      return next;
    });
  };

  const applyConfirmedOrderToAccount = (order: ConsumptionOrder) => {
    const netDelta = order.earnedPoints - order.redeemedPoints;
    const nextPoints = Math.max(0, customerPoints + netDelta);

    const newEntries: PointTransaction[] = [
      {
        id: `tx-${order.id}-1`,
        createdAt: nowTimeLabel(),
        label: `Orden ${order.id.slice(-4).toUpperCase()} (${order.customerName}) · ${money(order.amountUsd)}`,
        pointsDelta: order.earnedPoints,
        amountUsd: order.amountUsd,
        kind: 'purchase',
      },
      ...(order.redeemedPoints > 0
        ? [
            {
              id: `tx-${order.id}-2`,
              createdAt: nowTimeLabel(),
              label: `Canje: ${config.loyalty.rewardTitle}`,
              pointsDelta: -order.redeemedPoints,
              amountUsd: 0,
              kind: 'redeem' as const,
            },
          ]
        : []),
    ];

    setCustomerPoints(nextPoints);
    setCustomerVisits((prev) => prev + 1);
    setTotalSpend((prev) => Number((prev + order.amountUsd).toFixed(2)));
    setTransactions((prev) => [...newEntries, ...prev]);
    return nextPoints;
  };

  const handleConfirmOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'confirmed') return;

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'confirmed' } : o))
    );
    const updatedPts = applyConfirmedOrderToAccount(target);
    setOrderMessage(
      `Orden ${orderId.slice(-4).toUpperCase()} confirmada: +${money(target.amountUsd)} asignados al consumo y saldo actualizado a ${updatedPts} pts.`
    );
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    const activeClientName = customerName.trim() || config.defaultCustomerName;
    const didRedeem = rewardUnlocked && redeemReward;
    const whatsappUrl = buildWhatsappUrl(activeClientName);

    const createdOrder: ConsumptionOrder = {
      id: `ord-${Date.now()}`,
      createdAt: nowTimeLabel(),
      customerName: activeClientName,
      itemsSummary: cartItems
        .map(({ item, quantity }) => `${quantity}× ${item.name}`)
        .join(', '),
      itemCount,
      amountUsd: totalToPay,
      earnedPoints,
      redeemedPoints: didRedeem ? rewardGoal : 0,
      status: 'pending',
    };

    setOrders((prev) => [createdOrder, ...prev]);
    setRedeemReward(false);
    setCart({});
    setCartOpen(false);

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setOrderMessage(
      `Orden enviada (${money(totalToPay)} · +${earnedPoints} pts). Ya aparece en el Centro de gestión para confirmar el consumo en tiempo real.`
    );
  };

  const handleManualPointsAdjust = (delta: number) => {
    setCustomerPoints((prev) => {
      const next = Math.max(0, prev + delta);
      const appliedDelta = next - prev;
      if (appliedDelta !== 0) {
        setTransactions((txs) => [
          {
            id: `tx-man-${Date.now()}`,
            createdAt: nowTimeLabel(),
            label:
              appliedDelta > 0
                ? 'Ajuste manual en gestión (+puntos)'
                : 'Descuento manual en gestión (-puntos)',
            pointsDelta: appliedDelta,
            amountUsd: 0,
            kind: 'manual',
          },
          ...txs,
        ]);
      }
      return next;
    });
  };

  const resetPointsFromZero = () => {
    setCustomerPoints(0);
    setCustomerVisits(0);
    setTotalSpend(0);
    setTierOverride('auto');
    setTransactions([]);
    setOrders([]);
    setRedeemReward(false);
    setCart({});
    setCartOpen(false);
    setOrderMessage('Sistema de órdenes, puntos y consumo reiniciado a 0.');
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

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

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
                {pendingOrdersCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-300 px-1 text-[9px] font-black text-[#0F2618]">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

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
                        por cada dólar de consumo.
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      isFrequentCustomer
                        ? 'bg-[#E7B85B] text-[#0F2618]'
                        : 'border border-white/15 bg-white/10 text-[#F3CE7E]'
                    }`}
                  >
                    {isFrequentCustomer ? 'Cliente Frecuente' : 'Cliente Nuevo'} · {projectedVisits}{' '}
                    {projectedVisits === 1 ? 'visita' : 'visitas'}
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
                        {projectedPoints}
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
                      {config.loyalty.rewardGoal} pts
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
                      : `Te faltan ${Math.max(0, config.loyalty.rewardGoal - projectedPoints)} puntos para tu recompensa`}
                  </span>
                  <span>{Math.round(progressWidth)}% completado</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7B85B]/25 bg-[#E7B85B]/[0.08] p-3">
                  <div className="flex items-center gap-2">
                    <Gift size={17} className="shrink-0 text-[#E7B85B]" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#E7B85B]">
                        Tu próxima recompensa
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white">
                        {config.loyalty.rewardTitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!rewardUnlocked || subtotal <= 0}
                    onClick={() => setRedeemReward((current) => !current)}
                    className={`rounded-xl px-4 py-2.5 text-[10px] font-extrabold transition ${
                      redeemReward
                        ? 'bg-emerald-500 text-[#0F2618] hover:bg-emerald-400'
                        : rewardUnlocked && subtotal > 0
                          ? 'bg-[#E7B85B] text-[#0F2618] shadow-lg hover:-translate-y-0.5'
                          : 'cursor-not-allowed bg-white/10 text-white/35'
                    }`}
                  >
                    {redeemReward ? 'Recompensa aplicada' : 'Canjear recompensa'}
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
                      <p className="text-xs font-black text-[#10291A]">Pedido rápido por WhatsApp</p>
                      <p className="text-[10px] text-[#5B7264]">
                        Se envía a gestión y WhatsApp en vivo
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
                      Agrega platos o bebidas de la carta para ver tu pedido aquí y enviarlo por
                      WhatsApp.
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
                      onClick={handleCheckout}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[11px] font-extrabold shadow-md transition hover:opacity-95"
                      style={{ backgroundColor: activeAccent, color: accentBtnText }}
                    >
                      <Send size={13} /> Enviar WhatsApp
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
                return (
                  <article
                    key={item.id}
                    className={`card-in group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[1.5rem] border bg-[#FFFDF9]/95 p-4 shadow-[0_5px_22px_rgba(16,41,26,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(16,41,26,0.12)] ${
                      item.available ? 'border-[#E2D6C1]' : 'border-[#E2D6C1] opacity-65'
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
                          {!item.available && (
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
                        {item.available &&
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
                                onClick={() => changeQuantity(item.id, 1)}
                                aria-label={`Agregar una unidad de ${item.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg transition"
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

          {orderMessage && (
            <div className="mt-7 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 shadow-sm">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={20} />
              <div className="flex-1">
                <p className="text-xs font-extrabold">Actualización en tiempo real</p>
                <p className="mt-1 text-xs leading-5">{orderMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => setOrderMessage('')}
                aria-label="Cerrar mensaje"
                className="rounded-lg p-1 text-emerald-800 hover:bg-emerald-100"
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
              <SectionEyebrow accentColor={activeAccent}>Operación y fidelización</SectionEyebrow>
              <h1 className="font-editorial text-3xl font-bold tracking-[-0.02em] text-[#10291A] sm:text-4xl">
                Centro de gestión
              </h1>
              <p className="mt-1 text-xs text-[#5B7264]">
                Confirma órdenes de consumo, asigna puntos/visitas en tiempo real y gestiona la carta.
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

          {orderMessage && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 shadow-sm">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={20} />
              <div className="flex-1">
                <p className="text-xs font-extrabold">Sincronización en tiempo real</p>
                <p className="mt-1 text-xs leading-5">{orderMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => setOrderMessage('')}
                aria-label="Cerrar mensaje"
                className="rounded-lg p-1 text-emerald-800 hover:bg-emerald-100"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr]">
            <div className="space-y-5">
              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${activeAccent}1A`, color: activeAccent }}
                    >
                      <ClipboardList size={19} />
                    </div>
                    <div>
                      <h2 className="text-sm font-black text-[#10291A]">Órdenes de consumo</h2>
                      <p className="text-[10px] text-[#788C80]">
                        Confirma para asignar consumo, visita y puntos
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F7E9CE] px-2.5 py-1 text-[10px] font-extrabold text-[#9A6710]">
                    {orders.length} {orders.length === 1 ? 'orden' : 'órdenes'}
                  </span>
                </div>

                <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {orders.length > 0 ? (
                    orders.map((order) => {
                      const isConfirmed = order.status === 'confirmed';
                      return (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-[#E2D6C1] bg-[#FBF5EC]/80 p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-extrabold text-[#10291A]">
                                {order.customerName} ·{' '}
                                <span style={{ color: activeAccent }}>
                                  {money(order.amountUsd)}
                                </span>
                              </p>
                              <p className="mt-0.5 text-[10px] text-[#5B7264]">
                                {order.createdAt} · +{order.earnedPoints} pts
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {isConfirmed ? 'Confirmado' : 'Pendiente'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-4 text-[#284734]">
                            {order.itemsSummary}
                          </p>
                          <div className="mt-2.5 flex justify-end">
                            {!isConfirmed ? (
                              <button
                                type="button"
                                onClick={() => handleConfirmOrder(order.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-extrabold shadow-xs transition hover:opacity-95"
                                style={{ backgroundColor: activeAccent, color: accentBtnText }}
                              >
                                <Check size={12} /> Confirmar pedido
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 size={12} /> Consumo asignado
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="rounded-xl border border-dashed border-[#D8C8AE] bg-[#FBF5EC]/45 px-3 py-6 text-center text-[11px] text-[#5B7264]">
                      Sin órdenes aún. Envía un pedido desde la carta para confirmarlo aquí.
                    </p>
                  )}
                </div>
              </section>

              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F7E9CE] text-[#9A6710]">
                    <History size={19} />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-[#10291A]">Movimientos de puntos</h2>
                    <p className="text-[10px] text-[#788C80]">
                      Consumo acumulado: <strong>{money(totalSpend)}</strong> · Visitas:{' '}
                      <strong>{customerVisits}</strong>
                    </p>
                  </div>
                </div>

                <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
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
                      Sin movimientos confirmados aún. Confirma una orden para sumar puntos.
                    </p>
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-5">
              <section className="rounded-[1.7rem] border border-[#E2D6C1] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(16,41,26,0.06)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7E9CE] text-[#9A6710]">
                      <Award size={21} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-[#10291A]">
                        Fidelización, visitas y estado del cliente
                      </h2>
                      <p className="text-[10px] text-[#788C80]">
                        Asigna visitas/consumo o define si el cliente es Nuevo o Frecuente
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

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2D6C1] bg-[#FBF5EC]/80 p-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                      Estado asignado al cliente actual
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#10291A]">
                      {isFrequentCustomer ? 'Frecuente' : 'Nuevo'} · {customerPoints} pts ·{' '}
                      {customerVisits} {customerVisits === 1 ? 'visita' : 'visitas'} ·{' '}
                      {money(totalSpend)}
                    </p>
                  </div>
                  <div className="flex rounded-xl border border-[#D8C8AE] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setTierOverride('auto')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'auto'
                          ? 'bg-[#0F2618] text-white'
                          : 'text-[#435D4E] hover:bg-[#FBF5EC]'
                      }`}
                    >
                      Por consumo
                    </button>
                    <button
                      type="button"
                      onClick={() => setTierOverride('frequent')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'frequent'
                          ? 'bg-[#0F2618] text-white'
                          : 'text-[#435D4E] hover:bg-[#FBF5EC]'
                      }`}
                    >
                      Frecuente
                    </button>
                    <button
                      type="button"
                      onClick={() => setTierOverride('new')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'new'
                          ? 'bg-[#0F2618] text-white'
                          : 'text-[#435D4E] hover:bg-[#FBF5EC]'
                      }`}
                    >
                      Nuevo
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleManualPointsAdjust(-10)}
                    className="rounded-lg border border-[#D8C8AE] bg-[#FBF5EC] px-3 py-1.5 text-[10px] font-extrabold text-[#14532D] hover:bg-[#F1E7D5]"
                  >
                    -10 pts
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualPointsAdjust(10)}
                    className="rounded-lg border border-[#D8C8AE] bg-[#FBF5EC] px-3 py-1.5 text-[10px] font-extrabold text-[#14532D] hover:bg-[#F1E7D5]"
                  >
                    +10 pts
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualPointsAdjust(50)}
                    className="rounded-lg border border-[#D8C8AE] bg-[#FBF5EC] px-3 py-1.5 text-[10px] font-extrabold text-[#14532D] hover:bg-[#F1E7D5]"
                  >
                    +50 pts
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                      Visitas registradas del cliente
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={customerVisits}
                      onChange={(event) =>
                        setCustomerVisits(Math.max(0, Number(event.target.value) || 0))
                      }
                      className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                    />
                  </label>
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
                      Consumo acumulado del cliente ($)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={totalSpend}
                      onChange={(event) =>
                        setTotalSpend(Math.max(0, Number(event.target.value) || 0))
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
                      Puntos actuales del cliente
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={customerPoints}
                      onChange={(event) =>
                        setCustomerPoints(Math.max(0, Number(event.target.value) || 0))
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
                      min={10}
                      value={config.loyalty.rewardGoal}
                      onChange={(event) =>
                        updateLoyalty({
                          rewardGoal: Math.max(10, Number(event.target.value) || 10),
                        })
                      }
                      className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                      Valor del descuento ($)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.25"
                      value={config.loyalty.rewardDiscount}
                      onChange={(event) =>
                        updateLoyalty({
                          rewardDiscount: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                      className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#14532D]"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#435D4E]">
                      Nombre de la recompensa
                    </span>
                    <input
                      value={config.loyalty.rewardTitle}
                      onChange={(event) => updateLoyalty({ rewardTitle: event.target.value })}
                      className="w-full rounded-xl border border-[#D8C8AE] bg-[#FBF5EC]/60 px-3.5 py-3 text-xs font-semibold outline-none focus:border-[#14532D]"
                    />
                  </label>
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
                        {config.catalogHeading} en tiempo real
                      </h2>
                      <p className="text-[10px] text-[#788C80]">
                        Edita precios, disponibilidad o agrega nuevos ítems al instante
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
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      step="0.25"
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      placeholder="Precio ($)"
                      className="rounded-xl border border-[#D8C8AE] bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#14532D]"
                    />
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="rounded-xl border border-[#D8C8AE] bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-[#14532D]"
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
                  {config.items.map((item) => (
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
                      <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <label className="flex items-center gap-1.5 rounded-lg border border-[#D8C8AE] bg-white px-2.5 py-2">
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
                            className="w-16 bg-transparent text-xs font-black text-[#10291A] outline-none"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, { available: !item.available })}
                          className={`min-w-[100px] rounded-lg px-3 py-2 text-[10px] font-extrabold transition ${
                            item.available
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          }`}
                        >
                          {item.available ? 'Disponible' : 'Agotado'}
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
                  ))}
                </div>
              </section>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2C58E] bg-[#FBF2E1] p-4">
            <div className="flex flex-1 items-center justify-between gap-3 text-[#14532D]">
              <div className="flex items-center gap-2">
                <Database size={17} className="shrink-0 text-[#C88A1E]" />
                <p className="text-[10px] font-semibold">
                  Esta es una versión demo lista para conectar con base de datos y funcionar en tiempo real; invierte con AbbaMend tlf. 593 981833974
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
                    <p className="mt-1 text-[10px] text-[#5B7264]">{money(item.price)} por unidad</p>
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
                      onClick={() => changeQuantity(item.id, 1)}
                      className="rounded-lg p-1.5 hover:bg-white"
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
                  Al confirmar este pedido sumarías +{earnedPoints} puntos (total: {pointsAfterOrder}{' '}
                  pts).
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
                  onClick={handleCheckout}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ backgroundColor: activeAccent, color: accentBtnText }}
                >
                  <Send size={15} /> Enviar pedido por WhatsApp
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
