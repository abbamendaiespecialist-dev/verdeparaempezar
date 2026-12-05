import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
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
    customerPoints?: number;
    customerVisits?: number;
    totalSpend?: number;
  }) => void;
}

const STORAGE_COLOR_KEY = 'nelsmari_bistro_color_v1';

const NELSMARI_CONFIG: BrandConfig = {
  tabLabel: 'NELSMARI BISTRO',
  brandName: 'NELSMARI BISTRO',
  taglineSmallItalic: 'Alta cocina · experiencia termal',
  eyebrowBadge: 'Bistró de autor · cocina de fusión',
  heroTitleTop: 'Una experiencia',
  heroTitleAccent: 'para saborear sin prisa.',
  heroCtaLabel: 'Descubrir el menú',
  navCatalogLabel: 'Menú de autor',
  catalogEyebrow: 'Cocina francesa · argentina · ecuatoriana',
  catalogHeading: 'Menús y experiencias NELSMARI',
  catalogSubtitle:
    'Experiencias gastronómicas bajo reserva, con cupos sujetos a disponibilidad. Descubre la propuesta del chef y consulta las opciones de piscina termal.',
  ownerBackToCatalogLabel: 'Volver a menús y experiencias',
  subtitle:
    'Alta cocina de autor, sabores de inspiración francesa y argentina, fusión ecuatoriana y coctelería.',
  locationBadge: 'Bistró de autor · Solo con reserva',
  defaultAccentColor: '#A88B5A',
  logoCandidates: ['/nelsmari.jpg', '/nelsmari.png', '/nelsmari.jpeg', '/nelsmari.webp'],
  whatsappPhone: '',
  clientLabel: 'Comensal',
  defaultCustomerName: 'Invitado NELSMARI',
  pillarOne: 'Menús de autor',
  pillarTwo: 'Reserva anticipada',
  pillarThree: 'Experiencia termal',
  categories: [
    'Todos',
    'Menú degustación',
    'Platos de autor',
    'Piscina termal',
    'Coctelería',
  ],
  loyalty: {
    pointsPerDollar: 1,
    frequentVisitsThreshold: 3,
    frequentSpendThreshold: 65,
    rewardGoal: 50,
    rewardTitle: 'Cortesía NELSMARI',
    rewardDiscount: 5,
  },
  items: [
    {
      id: 'm1',
      name: 'Menú degustación · Cinco tiempos',
      description:
        'Tartar de salmón con Dijon, olivas y alcaparras; pulpo ahumado con portobelos, pomodoro y provoleta; bife de chorizo y ravioles en demi-glace; solomillo curado con tomates gratinados y rúcula en balsámico; tarta vasca. Incluye selección de vinos, frozen de maracuyá y sidra española.',
      price: 65,
      category: 'Menú degustación',
      tag: 'Experiencia del chef',
      available: true,
    },
    {
      id: 'm2',
      name: 'Menú de inspiración francesa',
      description:
        'Propuesta de cocina francesa de autor. Consulta el menú vigente, maridaje y disponibilidad al solicitar tu reserva.',
      price: 48,
      category: 'Platos de autor',
      tag: 'Cocina francesa',
      available: true,
    },
    {
      id: 'm3',
      name: 'Menú de inspiración argentina',
      description:
        'Platos seleccionados y sabores de inspiración argentina, con el sello del chef y guiños de cocina ecuatoriana.',
      price: 55,
      category: 'Platos de autor',
      tag: 'Cocina argentina',
      available: true,
    },
    {
      id: 'm4',
      name: 'Experiencia piscina termal',
      description:
        'Acceso a la piscina de agua termal. Según la fecha y propuesta, puede estar incluido en un menú o funcionar con cover consumible. Confirmar condiciones antes de reservar.',
      price: 20,
      category: 'Piscina termal',
      tag: 'Bienestar y gastronomía',
      available: true,
    },
    {
      id: 'm5',
      name: 'Coctelería de autor',
      description:
        'Selección de coctelería y bebidas para acompañar la experiencia. Carta y disponibilidad a confirmar.',
      price: 12,
      category: 'Coctelería',
      tag: 'Bar NELSMARI',
      available: true,
    },
  ],
};

const money = (value: number) =>
  value <= 0
    ? 'Por confirmar'
    : new Intl.NumberFormat('es-EC', {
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
  if (clean.length !== 6) return { r: 168, g: 139, b: 90 };
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function getContrastTextColor(hex: string): string {
  const { r, g, b } = parseRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64 ? '#1E140E' : '#FFFFFF';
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

function BistroWatermarkPattern({ accentColor }: { accentColor: string }) {
  const patternSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220" fill="none">
      <g transform="rotate(-18 58 58)" stroke="${accentColor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M36 48h34v14a17 17 0 0 1-34 0V48z"/>
        <path d="M70 51h6a6 6 0 0 1 0 12h-6"/>
        <path d="M44 37c0-4 4-5 4-9"/>
        <path d="M55 37c0-4 4-5 4-9"/>
        <path d="M65 37c0-4 4-5 4-9"/>
      </g>
      <g transform="translate(145 45) rotate(22)">
        <ellipse cx="14" cy="18" rx="9" ry="13" stroke="${accentColor}" stroke-width="1.5"/>
        <path d="M14 5c-2 5 2 8 0 13s-2 8 0 13" stroke="${accentColor}" stroke-width="1.4" stroke-linecap="round"/>
      </g>
      <g transform="translate(126 135) rotate(-12)">
        <text x="0" y="14" fill="${accentColor}" font-family="Georgia, serif" font-style="italic" font-size="11" letter-spacing="1.5">NELSMARI · Bistró</text>
      </g>
      <g transform="translate(42 146) rotate(14)">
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
          className="flex h-44 w-full items-center justify-center overflow-hidden rounded-[1.5rem] border border-[#C5AB89] bg-[#F7F1E5] shadow-[0_12px_28px_rgba(36,21,14,0.14)] sm:h-52"
          style={{
            boxShadow: `0 0 0 2px ${accentColor}33, 0 12px 28px rgba(36,21,14,0.14)`,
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
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>
      );
    }

    return (
      <div
        className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-[1.5rem] border border-dashed border-[#B89A74] bg-[#FFFDF9]/80 text-center sm:h-52"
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
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F7F1E5] shadow-[0_10px_28px_rgba(0,0,0,0.24)] ring-2"
        style={{
          width: size,
          height: size,
          borderColor: accentColor,
          boxShadow: `0 0 0 2px ${accentColor}66, 0 10px 28px rgba(0,0,0,0.28)`,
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
          className="h-full w-full object-cover"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.24)] ring-2 ring-[#E8C589]/60"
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
      <span className="h-[2px] w-6 rounded-full bg-[#B67A45]" />
      {children}
    </div>
  );
}

function HeroWatermark() {
  const patternSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="190" height="190" viewBox="0 0 190 190" fill="none">
      <g transform="translate(36 34) rotate(-16)" stroke="#5A331B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="26" cy="30" rx="18" ry="23"/>
        <path d="M26 7c-3 8 3 14 0 23s-3 14 0 23"/>
        <ellipse cx="20.5" cy="30" rx="4.2" ry="8.5"/>
        <ellipse cx="31.5" cy="30" rx="4.2" ry="8.5"/>
        <path d="M26 7c4-7 13-9 19-6-3 6-10 9-19 6z"/>
      </g>
      <g transform="translate(114 108) rotate(20)" stroke="#5A331B" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="22" cy="26" rx="15" ry="19"/>
        <path d="M22 7c-2.5 7 2.5 12 0 19s-2.5 12 0 19"/>
        <ellipse cx="17.5" cy="26" rx="3.5" ry="7"/>
        <ellipse cx="26.5" cy="26" rx="3.5" ry="7"/>
        <path d="M22 7c3.5-6 11-7.5 16-5-2.5 5-8.5 7.5-16 5z"/>
      </g>
    </svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 opacity-[0.095]"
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
  const [config, setConfig] = useState<BrandConfig>(NELSMARI_CONFIG);
  const [accentColor, setAccentColor] = useState<string>(
    () => readStorage(STORAGE_COLOR_KEY) || NELSMARI_CONFIG.defaultAccentColor
  );
  const [mode, setMode] = useState<ViewMode>('client');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const [customerPoints, setCustomerPoints] = useState<number>(0);
  const [customerVisits, setCustomerVisits] = useState<number>(0);
  const [totalSpend, setTotalSpend] = useState<number>(0);
  const [tierOverride, setTierOverride] = useState<TierMode>('auto');
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [redeemReward, setRedeemReward] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('25');
  const [newItemCategory, setNewItemCategory] = useState<string>('Menú degustación');
  const [newItemTag, setNewItemTag] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');

  const activeAccent = accentColor || config.defaultAccentColor;
  const accentBtnText = getContrastTextColor(activeAccent);

  useEffect(() => {
    if (!realtimeAdapter?.enabled || !realtimeAdapter.onSyncSnapshot) return;

    realtimeAdapter.onSyncSnapshot({
      items: config.items,
      loyalty: config.loyalty,
      customerPoints,
      customerVisits,
      totalSpend,
    });
  }, [
    realtimeAdapter,
    config.items,
    config.loyalty,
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
        'Propuesta de autor disponible bajo reserva en NELSMARI BISTRO.',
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
    setNewItemPrice('25');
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

  const buildWhatsappUrl = () => {
    const phone = config.whatsappPhone.replace(/\D/g, '');
    const orderLines = cartItems.map(
      ({ item, quantity }) => `• ${quantity} x ${item.name} — ${money(item.price * quantity)}`
    );
    const message = [
      `Hola ${config.brandName}, quisiera consultar disponibilidad o reservar:`,
      ...orderLines,
      `Subtotal: ${money(subtotal)}`,
      ...(discountAmount > 0 ? [`Recompensa aplicada: -${money(discountAmount)}`] : []),
      `Total: ${money(totalToPay)}`,
      `Puntos ganados: +${earnedPoints}`,
      `Saldo acumulado: ${pointsAfterOrder} pts`,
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

  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    const whatsappUrl = buildWhatsappUrl();
    const didRedeem = rewardUnlocked && redeemReward;
    const netDelta = didRedeem ? earnedPoints - rewardGoal : earnedPoints;

    const newEntries: PointTransaction[] = [
      {
        id: `tx-${Date.now()}-1`,
        createdAt: nowTimeLabel(),
        label: `Reserva/Pedido (${itemCount} ${itemCount === 1 ? 'ítem' : 'ítems'}) · ${money(totalToPay)}`,
        pointsDelta: earnedPoints,
        amountUsd: totalToPay,
        kind: 'purchase',
      },
      ...(didRedeem
        ? [
            {
              id: `tx-${Date.now()}-2`,
              createdAt: nowTimeLabel(),
              label: `Canje: ${config.loyalty.rewardTitle}`,
              pointsDelta: -rewardGoal,
              amountUsd: -discountAmount,
              kind: 'redeem' as const,
            },
          ]
        : []),
    ];

    setCustomerPoints((prev) => Math.max(0, prev + netDelta));
    setCustomerVisits((prev) => prev + 1);
    setTotalSpend((prev) => Number((prev + totalToPay).toFixed(2)));
    setTransactions((prev) => [...newEntries, ...prev]);
    setRedeemReward(false);
    setCart({});
    setCartOpen(false);

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setOrderMessage(
      `Registro actualizado (+${earnedPoints} pts${didRedeem ? `, -${rewardGoal} pts canjeados` : ''}). Saldo actual: ${Math.max(0, customerPoints + netDelta)} pts.`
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
    setRedeemReward(false);
    setCart({});
    setCartOpen(false);
    setOrderMessage('Sistema de puntos y consumo reiniciado a 0.');
    setSelectedCategory('Todos');
    setSearchTerm('');
  };

  const renderCategoryIcon = (category: string) => {
    const lower = category.toLowerCase();
    if (lower.includes('coctel') || lower.includes('bebida')) {
      return <Coffee size={20} />;
    }
    return <UtensilsCrossed size={20} />;
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F7F1E5] pb-28 text-[#24160F] selection:bg-[#E7C68A] selection:text-[#24160F]">
      <BistroWatermarkPattern accentColor={activeAccent} />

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
      <header className="sticky top-0 z-40 border-b border-[#E5D7C3] bg-[#1E130D]/95 text-white shadow-[0_8px_28px_rgba(30,19,13,0.18)] backdrop-blur-xl">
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
              <p className="truncate text-[10px] italic text-[#E7C488] sm:text-xs">
                {config.taglineSmallItalic}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setMode('client')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-bold transition sm:px-3 ${
                  mode === 'client'
                    ? 'shadow-lg'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                }`}
                style={
                  mode === 'client'
                    ? {
                        backgroundColor: activeAccent,
                        color: accentBtnText,
                        boxShadow: `0 10px 24px -6px ${activeAccent}66`,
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
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-bold transition sm:px-3 ${
                  mode === 'owner'
                    ? 'bg-[#E3BA74] text-[#24150E] shadow-lg shadow-[#E3BA74]/20'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                <SlidersHorizontal size={14} />
                <span className="hidden sm:inline">Centro de gestión</span>
                <span className="sm:hidden">Gestión</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {mode === 'client' ? (
        <main className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8 lg:px-8">
          <section className="card-in relative isolate overflow-hidden rounded-tl-[2.75rem] rounded-tr-[1.1rem] rounded-br-[2.75rem] rounded-bl-[1.1rem] border border-[#C9B396] bg-[#EFE4D2] text-[#24150E] shadow-[0_22px_55px_rgba(78,48,29,0.14)]">
            <div
              className="absolute inset-0 z-0"
              style={{
                background: `radial-gradient(circle at 88% 15%, ${activeAccent}22, transparent 42%), linear-gradient(135deg, #F5ECDD 0%, #EADAC2 60%, #E1CCA9 100%)`,
              }}
            />
            <HeroWatermark />

            <div className="relative z-10 grid items-stretch gap-6 p-5 sm:p-8 lg:grid-cols-[1.22fr_0.78fr] lg:gap-8 lg:p-10">
              <div className="flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#C5AB89] bg-[#FFFDF9]/85 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4A3224]">
                    <UtensilsCrossed size={13} style={{ color: activeAccent }} />
                    <span>{config.brandName}</span>
                    <span className="text-[#9E7F5A]">·</span>
                    <span className="italic font-semibold text-[#6E4226]">
                      {config.taglineSmallItalic}
                    </span>
                  </div>

                  <h1 className="font-editorial mt-5 max-w-2xl text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-[#1D110B] sm:text-5xl lg:text-[3.35rem]">
                    {config.heroTitleTop}{' '}
                    <span
                      className="block italic font-semibold"
                      style={{ color: activeAccent }}
                    >
                      {config.heroTitleAccent}
                    </span>
                  </h1>

                  <p className="mt-4 max-w-xl text-sm leading-6 text-[#4A3224] sm:text-base">
                    {config.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#carta"
                    className="inline-flex items-center gap-2 rounded-tl-xl rounded-tr-sm rounded-br-xl rounded-bl-sm px-5 py-3 text-xs font-extrabold shadow-[0_10px_22px_rgba(78,48,29,0.22)] transition hover:-translate-y-0.5"
                    style={{
                      backgroundColor: activeAccent,
                      color: accentBtnText,
                    }}
                  >
                    {config.heroCtaLabel} <ChevronRight size={16} />
                  </a>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF9]/75 px-3 py-1.5 text-xs font-semibold text-[#4A3224]">
                    <MapPin size={13} style={{ color: activeAccent }} />
                    {config.locationBadge}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#7A3E1D]/25 bg-[#FFFDF9]/85 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  style={{ color: activeAccent }}
                >
                  <UtensilsCrossed size={13} /> {config.eyebrowBadge}
                </div>

                <div className="flex flex-1 flex-col justify-between rounded-[1.6rem] border border-[#C9B396] bg-[#FFFDF9]/80 p-3.5 shadow-xs backdrop-blur-xs sm:p-4">
                  <BrandLogoBadge
                    brandName={config.brandName}
                    logoCandidates={config.logoCandidates}
                    accentColor={activeAccent}
                    shape="banner"
                    onColorExtracted={handleSaveAccent}
                  />

                  <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#DFCEB6] pt-3 text-center">
                    <div className="flex flex-col items-center gap-1 px-1">
                      <UtensilsCrossed size={14} style={{ color: activeAccent }} />
                      <span className="text-[10px] font-bold leading-tight text-[#24150E]">
                        {config.pillarOne}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1 border-x border-[#DFCEB6] px-1">
                      <ShoppingBag size={14} style={{ color: activeAccent }} />
                      <span className="text-[10px] font-bold leading-tight text-[#24150E]">
                        {config.pillarTwo}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1 px-1">
                      <Award size={14} style={{ color: activeAccent }} />
                      <span className="text-[10px] font-bold leading-tight text-[#24150E]">
                        {config.pillarThree}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-7 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="relative overflow-hidden rounded-[1.75rem] border border-[#473023] bg-[#24160F]/95 p-5 text-white shadow-[0_18px_40px_rgba(36,21,14,0.14)] sm:p-6">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full blur-3xl"
                style={{ backgroundColor: `${activeAccent}3A` }}
              />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E7C488]/25 bg-[#E7C488]/10 text-[#E7C488]">
                      <Award size={23} />
                    </div>
                    <div>
                      <SectionEyebrow accentColor="#E7C488">Beneficios para ti</SectionEyebrow>
                      <h2 className="font-editorial text-lg font-bold tracking-tight sm:text-xl">
                        Club de Comensales Frecuentes
                      </h2>
                      <p className="mt-1 text-xs text-[#D2C2B2]">
                        Acumula{' '}
                        <strong className="text-[#F2D5A2]">
                          {config.loyalty.pointsPerDollar} puntos
                        </strong>{' '}
                        por cada dólar de consumo.
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      isFrequentCustomer
                        ? 'bg-[#E7C488] text-[#24150E]'
                        : 'border border-white/15 bg-white/10 text-[#F2D5A2]'
                    }`}
                  >
                    {isFrequentCustomer ? 'Comensal Frecuente' : 'Comensal Nuevo'} ·{' '}
                    {projectedVisits} {projectedVisits === 1 ? 'visita' : 'visitas'}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#CEBEB0]">
                      {config.clientLabel}: {config.defaultCustomerName} · Consumo:{' '}
                      {money(projectedSpend)}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                        {projectedPoints}
                      </span>
                      <span className="text-sm font-bold text-[#E7C488]">puntos</span>
                      {earnedPoints > 0 && (
                        <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-300">
                          +{earnedPoints} en este pedido
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#CEBEB0]">
                      Meta de recompensa
                    </p>
                    <p className="mt-1 text-xl font-black text-[#F2D5A2]">
                      {config.loyalty.rewardGoal} pts
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10 p-[2px]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progressWidth}%`,
                      background: `linear-gradient(90deg, ${activeAccent} 0%, #B67A45 55%, #E7C488 100%)`,
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#CEBEB0]">
                  <span>
                    {rewardUnlocked
                      ? '¡Recompensa desbloqueada!'
                      : `Te faltan ${Math.max(0, config.loyalty.rewardGoal - projectedPoints)} puntos para tu recompensa`}
                  </span>
                  <span>{Math.round(progressWidth)}% completado</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7C488]/20 bg-[#E7C488]/[0.08] p-3">
                  <div className="flex items-center gap-2">
                    <Gift size={17} className="shrink-0 text-[#E7C488]" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#E7C488]">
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
                        ? 'bg-emerald-500 text-[#102116] hover:bg-emerald-400'
                        : rewardUnlocked && subtotal > 0
                          ? 'bg-[#E7C488] text-[#24150E] shadow-lg hover:-translate-y-0.5'
                          : 'cursor-not-allowed bg-white/10 text-white/35'
                    }`}
                  >
                    {redeemReward ? 'Recompensa aplicada' : 'Canjear recompensa'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[1.75rem] border border-[#E5D7C3] bg-[#FFFDF9]/95 p-5 shadow-[0_12px_32px_rgba(36,21,14,0.08)] backdrop-blur-xs">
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
                      <p className="text-xs font-black text-[#24160F]">Reserva y pedido rápido</p>
                      <p className="text-[10px] text-[#7D6655]">
                        Se arma en vivo con lo que elijas del menú
                      </p>
                    </div>
                  </div>
                  {itemCount > 0 && (
                    <span className="rounded-full bg-[#F3E5CE] px-2.5 py-1 text-[10px] font-extrabold text-[#6E4226]">
                      {itemCount} {itemCount === 1 ? 'ítem' : 'ítems'}
                    </span>
                  )}
                </div>

                <div className="mt-4 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {cartItems.length > 0 ? (
                    cartItems.map(({ item, quantity }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EDE0CE] bg-[#F7F1E5]/70 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-[#24160F]">
                            {quantity} × {item.name}
                          </p>
                        </div>
                        <span className="shrink-0 font-black text-[#6E4226]">
                          {money(item.price * quantity)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#DFCEB6] bg-[#F7F1E5]/45 px-3 py-6 text-center text-[11px] text-[#7D6655]">
                      Selecciona menús, experiencia termal o coctelería para armar tu consulta por
                      WhatsApp.
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 border-t border-[#E5D7C3] pt-3.5">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#7D6655]">Total estimado</span>
                  <span className="text-base font-black text-[#24160F]">{money(totalToPay)}</span>
                </div>

                {cartItems.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="rounded-xl border border-[#DFD0BC] bg-[#F7F1E5] px-3 py-2.5 text-[11px] font-extrabold text-[#24160F] transition hover:bg-[#EFE4D2]"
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
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#22150E] px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:opacity-95"
                  >
                    Explorar el menú <ChevronRight size={14} />
                  </a>
                )}
              </div>
            </div>
          </section>

          <section id="carta" className="scroll-mt-28 pt-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SectionEyebrow accentColor={activeAccent}>{config.catalogEyebrow}</SectionEyebrow>
                <h2 className="font-editorial text-3xl font-bold tracking-[-0.02em] text-[#24160F] sm:text-4xl">
                  {config.catalogHeading}
                </h2>
                <p className="mt-1 text-xs text-[#7D6655] sm:text-sm">{config.catalogSubtitle}</p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8F7765]"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar menú o experiencia..."
                  className="w-full rounded-xl border border-[#DFD0BC] bg-[#FFFDF9] py-3 pl-11 pr-4 text-xs font-medium text-[#24160F] outline-none transition placeholder:text-[#A38C79] focus:border-[#6E4226] focus:ring-4 focus:ring-[#6E4226]/10"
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
                        : 'border-[#DFD0BC] bg-[#FFFDF9]/90 text-[#695242] hover:border-[#6E4226] hover:text-[#24160F]'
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
                    className={`card-in group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[1.5rem] border bg-[#FFFDF9]/95 p-4 shadow-[0_5px_22px_rgba(36,21,14,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(36,21,14,0.12)] ${
                      item.available ? 'border-[#E5D7C3]' : 'border-[#E5D7C3] opacity-65'
                    }`}
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    <div
                      className="absolute -right-9 -top-10 h-28 w-28 rounded-full transition duration-500 group-hover:scale-125"
                      style={{ backgroundColor: `${activeAccent}14` }}
                    />
                    <div className="relative flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#332016] to-[#1A100A] text-[#E7C488] shadow-md">
                        {renderCategoryIcon(item.category)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.tag && (
                            <span className="rounded-full bg-[#F3E5CE] px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-[#6E4226]">
                              {item.tag}
                            </span>
                          )}
                          {!item.available && (
                            <span className="rounded-full bg-[#FCE7E5] px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-[#B4232A]">
                              Agotado
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-black leading-5 text-[#24160F]">
                          {item.name}
                        </h3>
                      </div>
                    </div>
                    <div className="relative mt-3">
                      <p className="min-h-[36px] text-[11px] leading-[1.55] text-[#7D6655]">
                        {item.description}
                      </p>
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-xl font-black tracking-tight text-[#24160F]">
                            {money(item.price)}
                          </p>
                          <p className="mt-0.5 text-[9px] font-bold text-[#8A5A36]">
                            +{points} puntos estimados
                          </p>
                        </div>
                        {item.available &&
                          (quantity > 0 ? (
                            <div className="flex items-center gap-2 rounded-xl border border-[#E5D7C3] bg-[#F7F1E5] p-1">
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, -1)}
                                aria-label={`Quitar una unidad de ${item.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#543724] transition hover:bg-white"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-4 text-center text-xs font-black text-[#24160F]">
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
                              className="inline-flex items-center gap-2 rounded-xl bg-[#22150E] px-4 py-3 text-[10px] font-extrabold text-white shadow-md transition hover:-translate-y-0.5"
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

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#DFD0BC] pt-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2.5">
              <BrandLogoBadge
                brandName={config.brandName}
                logoCandidates={config.logoCandidates}
                accentColor={activeAccent}
                size={40}
              />
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-[#24160F]">
                  {config.brandName}
                </p>
                <p className="text-[10px] text-[#7D6655]">{config.taglineSmallItalic}</p>
              </div>
            </div>
            <p className="text-[10px] text-[#8F7765]">
              {config.locationBadge} · {config.catalogEyebrow}
            </p>
          </div>
        </main>
      ) : (
        <main className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-7 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <SectionEyebrow accentColor={activeAccent}>Operación y fidelización</SectionEyebrow>
              <h1 className="font-editorial text-3xl font-bold tracking-[-0.02em] text-[#24160F] sm:text-4xl">
                Centro de gestión
              </h1>
              <p className="mt-1 text-xs text-[#7D6655]">
                Control directo de puntos, visitas, consumo, movimientos y disponibilidad del menú.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode('client')}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#22150E] px-4 py-3 text-xs font-extrabold text-white transition hover:opacity-90 sm:self-auto"
            >
              <Smartphone size={15} /> {config.ownerBackToCatalogLabel}
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-[0.78fr_1.22fr]">
            <div className="space-y-5">
              <section className="rounded-[1.7rem] border border-[#E5D7C3] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(36,21,14,0.06)] sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3E5CE] text-[#6E4226]">
                    <History size={19} />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-[#24160F]">Movimientos de puntos</h2>
                    <p className="text-[10px] text-[#8F7765]">
                      Consumo acumulado: <strong>{money(totalSpend)}</strong> · Visitas:{' '}
                      <strong>{customerVisits}</strong>
                    </p>
                  </div>
                </div>

                <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {transactions.length > 0 ? (
                    transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EDE0CE] bg-[#F7F1E5]/65 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-[#24160F]">{tx.label}</p>
                          <p className="text-[9px] text-[#7D6655]">{tx.createdAt}</p>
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
                    <p className="rounded-xl border border-dashed border-[#DFCEB6] bg-[#F7F1E5]/40 px-3 py-6 text-center text-[11px] text-[#7D6655]">
                      Sin movimientos aún. Selecciona una propuesta del menú para ver cómo acumula puntos.
                    </p>
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-5">
              <section className="rounded-[1.7rem] border border-[#E5D7C3] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(36,21,14,0.06)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3E5CE] text-[#6E4226]">
                      <Award size={21} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-[#24160F]">
                        Fidelización, visitas y estado del comensal
                      </h2>
                      <p className="text-[10px] text-[#8F7765]">
                        Asigna visitas/consumo o define si el comensal es Nuevo o Frecuente
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetPointsFromZero}
                    className="rounded-lg border border-[#D4B179] bg-[#FBF2E1] px-3 py-1.5 text-[10px] font-extrabold text-[#6E4226] transition hover:bg-[#F3E5CE]"
                  >
                    Resetear puntos a 0
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D7C3] bg-[#F7F1E5]/70 p-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Estado asignado al comensal actual
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#24160F]">
                      {isFrequentCustomer ? 'Frecuente' : 'Nuevo'} · {customerPoints} pts ·{' '}
                      {customerVisits} {customerVisits === 1 ? 'visita' : 'visitas'} ·{' '}
                      {money(totalSpend)}
                    </p>
                  </div>
                  <div className="flex rounded-xl border border-[#DFD0BC] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setTierOverride('auto')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'auto'
                          ? 'bg-[#22150E] text-white'
                          : 'text-[#695242] hover:bg-[#F7F1E5]'
                      }`}
                    >
                      Por consumo
                    </button>
                    <button
                      type="button"
                      onClick={() => setTierOverride('frequent')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'frequent'
                          ? 'bg-[#22150E] text-white'
                          : 'text-[#695242] hover:bg-[#F7F1E5]'
                      }`}
                    >
                      Frecuente
                    </button>
                    <button
                      type="button"
                      onClick={() => setTierOverride('new')}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                        tierOverride === 'new'
                          ? 'bg-[#22150E] text-white'
                          : 'text-[#695242] hover:bg-[#F7F1E5]'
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
                    className="rounded-lg border border-[#DFD0BC] bg-[#F7F1E5] px-3 py-1.5 text-[10px] font-extrabold text-[#543724] hover:bg-[#EFE5D4]"
                  >
                    -10 pts
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualPointsAdjust(10)}
                    className="rounded-lg border border-[#DFD0BC] bg-[#F7F1E5] px-3 py-1.5 text-[10px] font-extrabold text-[#543724] hover:bg-[#EFE5D4]"
                  >
                    +10 pts
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualPointsAdjust(50)}
                    className="rounded-lg border border-[#DFD0BC] bg-[#F7F1E5] px-3 py-1.5 text-[10px] font-extrabold text-[#543724] hover:bg-[#EFE5D4]"
                  >
                    +50 pts
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Visitas registradas del comensal
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={customerVisits}
                      onChange={(event) =>
                        setCustomerVisits(Math.max(0, Number(event.target.value) || 0))
                      }
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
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
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Consumo acumulado del comensal ($)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={totalSpend}
                      onChange={(event) =>
                        setTotalSpend(Math.max(0, Number(event.target.value) || 0))
                      }
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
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
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Puntos actuales del comensal
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={customerPoints}
                      onChange={(event) =>
                        setCustomerPoints(Math.max(0, Number(event.target.value) || 0))
                      }
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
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
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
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
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Valor del descuento ($)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={config.loyalty.rewardDiscount}
                      onChange={(event) =>
                        updateLoyalty({
                          rewardDiscount: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#695242]">
                      Nombre de la recompensa
                    </span>
                    <input
                      value={config.loyalty.rewardTitle}
                      onChange={(event) => updateLoyalty({ rewardTitle: event.target.value })}
                      className="w-full rounded-xl border border-[#DFD0BC] bg-[#F7F1E5]/50 px-3.5 py-3 text-xs font-semibold outline-none focus:border-[#6E4226]"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-[1.7rem] border border-[#E5D7C3] bg-[#FFFDF9] p-5 shadow-[0_8px_28px_rgba(36,21,14,0.06)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${activeAccent}1A`, color: activeAccent }}
                    >
                      <UtensilsCrossed size={21} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-[#24160F]">
                        {config.catalogHeading} en tiempo real
                      </h2>
                      <p className="text-[10px] text-[#8F7765]">
                        Edita precios, disponibilidad o agrega nuevas propuestas al instante
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F3E5CE] px-3 py-1.5 text-[10px] font-extrabold text-[#6E4226]">
                    {config.items.length} opciones
                  </span>
                </div>

                <div className="mt-4 grid gap-2.5 rounded-2xl border border-[#E5D7C3] bg-[#F7F1E5]/55 p-3.5 sm:grid-cols-2">
                  <input
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Nombre del nuevo menú o experiencia"
                    className="rounded-xl border border-[#DFD0BC] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#6E4226]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      placeholder="Precio ($)"
                      className="rounded-xl border border-[#DFD0BC] bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#6E4226]"
                    />
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="rounded-xl border border-[#DFD0BC] bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-[#6E4226]"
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
                    placeholder="Etiqueta opcional (ej. Temporada)"
                    className="rounded-xl border border-[#DFD0BC] bg-white px-3 py-2 text-xs outline-none focus:border-[#6E4226]"
                  />
                  <div className="flex gap-2">
                    <input
                      value={newItemDesc}
                      onChange={(e) => setNewItemDesc(e.target.value)}
                      placeholder="Descripción corta"
                      className="min-w-0 flex-1 rounded-xl border border-[#DFD0BC] bg-white px-3 py-2 text-xs outline-none focus:border-[#6E4226]"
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
                      className="flex flex-col gap-3 rounded-2xl border border-[#E5D7C3] bg-[#F7F1E5]/60 p-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#24160F]">{item.name}</p>
                        <p className="mt-0.5 text-[10px] text-[#7D6655]">
                          {item.category} · +{Math.floor(item.price * config.loyalty.pointsPerDollar)}{' '}
                          pts
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <label className="flex items-center gap-1.5 rounded-lg border border-[#DFD0BC] bg-white px-2.5 py-2">
                          <span className="text-[10px] font-bold text-[#7D6655]">$</span>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={item.price}
                            aria-label={`Precio de ${item.name}`}
                            onChange={(event) =>
                              updateItem(item.id, {
                                price: Math.max(0, Number(event.target.value) || 0),
                              })
                            }
                            className="w-16 bg-transparent text-xs font-black text-[#24160F] outline-none"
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
                          className="rounded-lg border border-[#DFD0BC] bg-white p-2 text-[#7D6655] transition hover:border-rose-200 hover:text-[#B91C24]"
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

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3C99C] bg-[#FBF2E1] p-4">
            <div className="flex items-center gap-2 text-[#6E4226]">
              <Database size={17} />
              <p className="text-[10px] font-semibold">
                esta una versión demo, lista para conectar con base de datos y funcionar en tiempo real; invierte con AbbaMend tlf. 593 0981833974
              </p>
            </div>
            <button
              type="button"
              onClick={resetPointsFromZero}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4B179] bg-white/80 px-3 py-2 text-[10px] font-extrabold text-[#6E4226] transition hover:bg-white"
            >
              <Info size={13} /> Reiniciar todo a 0
            </button>
          </div>
        </main>
      )}

      {mode === 'client' && itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DFD0BC] bg-[#FFFDF9]/95 px-3 py-3 shadow-[0_-12px_38px_rgba(36,21,14,0.13)] backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#22150E] text-[#E7C488]">
                <ShoppingBag size={19} />
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#FFFDF9] px-1 text-[9px] font-black"
                  style={{ backgroundColor: activeAccent, color: accentBtnText }}
                >
                  {itemCount}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7D6655]">
                  Tu selección
                </p>
                <p className="truncate text-lg font-black text-[#24160F]">{money(totalToPay)}</p>
              </div>
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-bold text-[#6E4226]">
                +{earnedPoints} puntos estimados
              </p>
              {discountAmount > 0 && (
                <p className="text-[9px] text-[#7D6655]">Recompensa aplicada</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-[11px] font-extrabold shadow-lg transition hover:-translate-y-0.5 sm:px-6"
              style={{ backgroundColor: activeAccent, color: accentBtnText }}
            >
              Revisar selección <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#170E09]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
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
            <div className="flex items-center justify-between border-b border-[#E5D7C3] bg-[#22150E] px-5 py-4 text-white sm:px-6">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-[#E7C488]">
                  {config.brandName}
                </p>
                <h2 id="cart-title" className="mt-0.5 text-lg font-black">
                  Tu selección
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Cerrar selección"
                className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[55vh] space-y-3 overflow-y-auto p-5 sm:p-6">
              {cartItems.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#E5D7C3] bg-white p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22150E] text-[#E7C488]">
                    {renderCategoryIcon(item.category)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#24160F]">{item.name}</p>
                    <p className="mt-1 text-[10px] text-[#7D6655]">{money(item.price)} por unidad</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-[#F7F1E5] p-1">
                    <button
                      type="button"
                      aria-label="Restar"
                      onClick={() => changeQuantity(item.id, -1)}
                      className="rounded-lg p-1.5 text-[#543724] hover:bg-white"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-5 text-center text-xs font-black text-[#24160F]">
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
                  <p className="w-20 text-right text-xs font-black text-[#24160F]">
                    {money(item.price * quantity)}
                  </p>
                </div>
              ))}
              {cartItems.length === 0 && (
                <p className="py-8 text-center text-xs text-[#7D6655]">Tu selección está vacía.</p>
              )}
            </div>
            <div className="border-t border-[#E5D7C3] bg-[#F7F1E5] p-5 sm:p-6">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#7D6655]">
                  <span>Subtotal</span>
                  <span>{money(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>Recompensa aplicada</span>
                    <span>-{money(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#DFD0BC] pt-3 text-base font-black text-[#24160F]">
                  <span>Total</span>
                  <span>{money(totalToPay)}</span>
                </div>
                <p className="text-[10px] font-bold text-[#6E4226]">
                  Con esta selección sumarías +{earnedPoints} puntos (total: {pointsAfterOrder} pts).
                </p>
              </div>
              <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCart({});
                    setRedeemReward(false);
                  }}
                  className="flex items-center justify-center rounded-xl border border-[#DFD0BC] bg-white px-4 py-3 text-[#7D6655] transition hover:border-rose-200 hover:text-[#B91C24]"
                  aria-label="Vaciar selección"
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
                  <Send size={15} /> Consultar o reservar por WhatsApp
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
