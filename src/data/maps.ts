import { BoardMapDefinition, BoardMapId, FlagCode, TileData } from '@/types/game';

const RENT_BY_PRICE: Record<number, { house: number; rents: [number, number, number, number, number, number] }> = {
  60: { house: 50, rents: [4, 20, 60, 190, 330, 460] },
  100: { house: 50, rents: [6, 30, 90, 270, 400, 550] },
  110: { house: 50, rents: [7, 35, 100, 300, 450, 600] },
  120: { house: 50, rents: [8, 40, 110, 330, 500, 650] },
  130: { house: 100, rents: [10, 45, 130, 380, 550, 720] },
  140: { house: 100, rents: [10, 50, 150, 450, 625, 750] },
  150: { house: 100, rents: [12, 55, 170, 480, 670, 820] },
  160: { house: 100, rents: [12, 60, 180, 500, 700, 900] },
  170: { house: 100, rents: [13, 65, 190, 525, 725, 925] },
  180: { house: 100, rents: [14, 70, 200, 550, 750, 950] },
  190: { house: 100, rents: [15, 75, 220, 580, 780, 980] },
  200: { house: 100, rents: [16, 80, 230, 600, 800, 1000] },
  210: { house: 150, rents: [18, 85, 245, 650, 850, 1050] },
  220: { house: 150, rents: [20, 90, 260, 710, 900, 1100] },
  230: { house: 150, rents: [21, 95, 280, 730, 925, 1125] },
  240: { house: 150, rents: [22, 100, 300, 750, 950, 1150] },
  250: { house: 150, rents: [22, 105, 315, 775, 965, 1165] },
  260: { house: 150, rents: [22, 110, 330, 800, 975, 1175] },
  270: { house: 150, rents: [24, 115, 345, 825, 1000, 1200] },
  280: { house: 150, rents: [24, 120, 360, 850, 1025, 1225] },
  290: { house: 200, rents: [25, 130, 380, 900, 1100, 1260] },
  300: { house: 200, rents: [26, 140, 400, 950, 1150, 1300] },
  310: { house: 200, rents: [27, 145, 425, 975, 1175, 1350] },
  320: { house: 200, rents: [28, 150, 450, 1000, 1200, 1400] },
  330: { house: 200, rents: [30, 160, 470, 1040, 1240, 1440] },
  360: { house: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  400: { house: 200, rents: [50, 200, 600, 1400, 1700, 2000] },
};

const COUNTRY_META: Record<
  string,
  { nameAr: string; nameEn: string; color: string; flagCode: FlagCode }
> = {
  brazil: { nameAr: 'البرازيل', nameEn: 'Brazil', color: '#22c55e', flagCode: 'BR' },
  palestine: { nameAr: 'فلسطين', nameEn: 'Palestine', color: '#10b981', flagCode: 'PS' },
  egypt: { nameAr: 'مصر', nameEn: 'Egypt', color: '#eab308', flagCode: 'EG' },
  saudi: { nameAr: 'السعودية', nameEn: 'Saudi Arabia', color: '#16a34a', flagCode: 'SA' },
  uae: { nameAr: 'الإمارات', nameEn: 'UAE', color: '#f97316', flagCode: 'AE' },
  italy: { nameAr: 'إيطاليا', nameEn: 'Italy', color: '#06b6d4', flagCode: 'IT' },
  germany: { nameAr: 'ألمانيا', nameEn: 'Germany', color: '#f59e0b', flagCode: 'DE' },
  china: { nameAr: 'الصين', nameEn: 'China', color: '#ef4444', flagCode: 'CN' },
  france: { nameAr: 'فرنسا', nameEn: 'France', color: '#6366f1', flagCode: 'FR' },
  uk: { nameAr: 'بريطانيا', nameEn: 'UK', color: '#ec4899', flagCode: 'GB' },
  usa: { nameAr: 'أمريكا', nameEn: 'USA', color: '#38bdf8', flagCode: 'US' },
};

function city(
  index: number,
  id: string,
  nameAr: string,
  nameEn: string,
  countryId: keyof typeof COUNTRY_META,
  price: number
): TileData {
  const meta = COUNTRY_META[countryId];
  const tier = RENT_BY_PRICE[price] ?? RENT_BY_PRICE[200];
  return {
    id,
    index,
    type: 'property',
    nameAr,
    nameEn,
    countryId,
    countryNameAr: meta.nameAr,
    countryNameEn: meta.nameEn,
    color: meta.color,
    flagCode: meta.flagCode,
    price,
    houseCost: tier.house,
    hotelCost: tier.house,
    rents: tier.rents,
  };
}

function airport(index: number, id: string, nameAr: string, nameEn: string): TileData {
  return {
    id,
    index,
    type: 'airport',
    nameAr,
    nameEn,
    price: 200,
    color: '#60a5fa',
  };
}

function utility(index: number, id: string, nameAr: string, nameEn: string): TileData {
  return {
    id,
    index,
    type: 'utility',
    nameAr,
    nameEn,
    price: 150,
    color: '#22d3ee',
  };
}

function special(
  index: number,
  type: TileData['type'],
  id: string,
  nameAr: string,
  nameEn: string,
  extra?: { taxPercent?: number; taxAmount?: number }
): TileData {
  return {
    id,
    index,
    type,
    nameAr,
    nameEn,
    ...extra,
  };
}

/**
 * 48-tile Mega Map (Default):
 * Brazil -> Palestine -> Egypt (كفر أبو حسين، الشرقية، القاهرة) -> Saudi Arabia -> UAE ->
 * Italy -> China -> France -> UK -> USA (New York = $400)
 */
const MEGA_TILES: TileData[] = [
  special(0, 'start', 'start', 'ابدأ', 'START'),
  // Top side (1..11)
  city(1, 'salvador', 'سلفادور', 'Salvador', 'brazil', 60),
  city(2, 'rio', 'ريو', 'Rio', 'brazil', 60),
  special(3, 'treasure', 'treasure-1', 'صندوق الكنز', 'Treasure'),
  city(4, 'gaza', 'غزة', 'Gaza', 'palestine', 100),
  city(5, 'ramallah', 'رام الله', 'Ramallah', 'palestine', 110),
  city(6, 'alquds', 'القدس', 'Al-Quds', 'palestine', 120),
  airport(7, 'quds-airport', 'مطار القدس', 'Al-Quds Airport'),
  special(8, 'tax', 'earnings-tax', 'ضريبة الدخل', 'Earnings Tax', { taxPercent: 10 }),
  city(9, 'kafr-abu-hussein', 'كفر أبو حسين', 'Kafr Abu Hussein', 'egypt', 130),
  city(10, 'sharqia', 'الشرقية', 'Sharqia', 'egypt', 140),
  city(11, 'cairo', 'القاهرة', 'Cairo', 'egypt', 150),

  // Corner Top-Right (12)
  special(12, 'prison', 'prison', 'في السجن', 'In Prison'),

  // Right side (13..23)
  city(13, 'dammam', 'الدمام', 'Dammam', 'saudi', 160),
  utility(14, 'power-co', 'شركة الكهرباء', 'Power Company'),
  city(15, 'jeddah', 'جدة', 'Jeddah', 'saudi', 170),
  city(16, 'riyadh', 'الرياض', 'Riyadh', 'saudi', 180),
  airport(17, 'cairo-airport', 'مطار القاهرة', 'Cairo Airport'),
  special(18, 'surprise', 'surprise-1', 'مفاجأة', 'Surprise'),
  city(19, 'sharjah', 'الشارقة', 'Sharjah', 'uae', 190),
  special(20, 'treasure', 'treasure-2', 'صندوق الكنز', 'Treasure'),
  city(21, 'abudhabi', 'أبوظبي', 'Abu Dhabi', 'uae', 200),
  city(22, 'dubai', 'دبي', 'Dubai', 'uae', 220),
  special(23, 'surprise', 'surprise-2', 'مفاجأة', 'Surprise'),

  // Corner Bottom-Right (24)
  special(24, 'vacation', 'vacation', 'إجازة', 'Vacation'),

  // Bottom side (25..35)
  city(25, 'venice', 'فينيسيا', 'Venice', 'italy', 220),
  special(26, 'treasure', 'treasure-3', 'صندوق الكنز', 'Treasure'),
  city(27, 'milan', 'ميلان', 'Milan', 'italy', 230),
  utility(28, 'water-co', 'شركة المياه', 'Water Company'),
  city(29, 'rome', 'روما', 'Rome', 'italy', 240),
  airport(30, 'dubai-airport', 'مطار دبي', 'Dubai Airport'),
  city(31, 'shenzhen', 'شينزن', 'Shenzhen', 'china', 250),
  special(32, 'surprise', 'surprise-3', 'مفاجأة', 'Surprise'),
  city(33, 'beijing', 'بكين', 'Beijing', 'china', 260),
  city(34, 'shanghai', 'شنغهاي', 'Shanghai', 'china', 280),
  special(35, 'treasure', 'treasure-4', 'صندوق الكنز', 'Treasure'),

  // Corner Bottom-Left (36)
  special(36, 'go_to_prison', 'go-to-prison', 'اذهب للسجن', 'Go to Prison'),

  // Left side (37..47)
  city(37, 'lyon', 'ليون', 'Lyon', 'france', 270),
  city(38, 'toulouse', 'تولوز', 'Toulouse', 'france', 280),
  city(39, 'paris', 'باريس', 'Paris', 'france', 290),
  special(40, 'surprise', 'surprise-4', 'مفاجأة', 'Surprise'),
  city(41, 'liverpool', 'ليفربول', 'Liverpool', 'uk', 300),
  city(42, 'manchester', 'مانشستر', 'Manchester', 'uk', 310),
  city(43, 'london', 'لندن', 'London', 'uk', 330),
  airport(44, 'jfk-airport', 'مطار JFK', 'JFK Airport'),
  city(45, 'san-francisco', 'سان فرانسيسكو', 'San Francisco', 'usa', 360),
  special(46, 'tax', 'premium-tax', 'ضريبة فاخرة', 'Premium Tax', { taxAmount: 75 }),
  city(47, 'new-york', 'نيويورك', 'New York', 'usa', 400),
];

/**
 * 40-tile Arab & World Map (compact 9 per side):
 * Brazil -> Palestine -> Egypt -> Saudi Arabia -> UAE -> China -> UK -> USA
 */
const ARAB_WORLD_TILES: TileData[] = [
  special(0, 'start', 'start', 'ابدأ', 'START'),
  city(1, 'salvador', 'سلفادور', 'Salvador', 'brazil', 60),
  special(2, 'treasure', 'treasure-1', 'صندوق الكنز', 'Treasure'),
  city(3, 'rio', 'ريو', 'Rio', 'brazil', 60),
  special(4, 'tax', 'earnings-tax', 'ضريبة الدخل', 'Earnings Tax', { taxPercent: 10 }),
  airport(5, 'quds-airport', 'مطار القدس', 'Al-Quds Airport'),
  city(6, 'gaza', 'غزة', 'Gaza', 'palestine', 100),
  city(7, 'ramallah', 'رام الله', 'Ramallah', 'palestine', 110),
  special(8, 'surprise', 'surprise-1', 'مفاجأة', 'Surprise'),
  city(9, 'alquds', 'القدس', 'Al-Quds', 'palestine', 120),

  special(10, 'prison', 'prison', 'في السجن', 'In Prison'),
  city(11, 'kafr-abu-hussein', 'كفر أبو حسين', 'Kafr Abu Hussein', 'egypt', 130),
  utility(12, 'power-co', 'شركة الكهرباء', 'Power Company'),
  city(13, 'sharqia', 'الشرقية', 'Sharqia', 'egypt', 140),
  city(14, 'cairo', 'القاهرة', 'Cairo', 'egypt', 160),
  airport(15, 'cairo-airport', 'مطار القاهرة', 'Cairo Airport'),
  city(16, 'dammam', 'الدمام', 'Dammam', 'saudi', 180),
  special(17, 'treasure', 'treasure-2', 'صندوق الكنز', 'Treasure'),
  city(18, 'jeddah', 'جدة', 'Jeddah', 'saudi', 190),
  city(19, 'riyadh', 'الرياض', 'Riyadh', 'saudi', 200),

  special(20, 'vacation', 'vacation', 'إجازة', 'Vacation'),
  city(21, 'sharjah', 'الشارقة', 'Sharjah', 'uae', 210),
  special(22, 'surprise', 'surprise-2', 'مفاجأة', 'Surprise'),
  city(23, 'abudhabi', 'أبوظبي', 'Abu Dhabi', 'uae', 220),
  city(24, 'dubai', 'دبي', 'Dubai', 'uae', 240),
  airport(25, 'dubai-airport', 'مطار دبي', 'Dubai Airport'),
  city(26, 'shenzhen', 'شينزن', 'Shenzhen', 'china', 260),
  utility(27, 'water-co', 'شركة المياه', 'Water Company'),
  city(28, 'beijing', 'بكين', 'Beijing', 'china', 270),
  city(29, 'shanghai', 'شنغهاي', 'Shanghai', 'china', 280),

  special(30, 'go_to_prison', 'go-to-prison', 'اذهب للسجن', 'Go to Prison'),
  city(31, 'liverpool', 'ليفربول', 'Liverpool', 'uk', 290),
  city(32, 'manchester', 'مانشستر', 'Manchester', 'uk', 300),
  special(33, 'treasure', 'treasure-3', 'صندوق الكنز', 'Treasure'),
  city(34, 'london', 'لندن', 'London', 'uk', 320),
  airport(35, 'jfk-airport', 'مطار JFK', 'JFK Airport'),
  special(36, 'surprise', 'surprise-3', 'مفاجأة', 'Surprise'),
  city(37, 'san-francisco', 'سان فرانسيسكو', 'San Francisco', 'usa', 360),
  special(38, 'tax', 'premium-tax', 'ضريبة فاخرة', 'Premium Tax', { taxAmount: 75 }),
  city(39, 'new-york', 'نيويورك', 'New York', 'usa', 400),
];

/**
 * 40-tile Classic Map with Palestine replacing Israel:
 */
const CLASSIC_PALESTINE_TILES: TileData[] = [
  special(0, 'start', 'start', 'ابدأ', 'START'),
  city(1, 'salvador', 'سلفادور', 'Salvador', 'brazil', 60),
  special(2, 'treasure', 'treasure-1', 'صندوق الكنز', 'Treasure'),
  city(3, 'rio', 'ريو', 'Rio', 'brazil', 60),
  special(4, 'tax', 'earnings-tax', 'ضريبة الدخل', 'Earnings Tax', { taxPercent: 10 }),
  airport(5, 'quds-airport', 'مطار القدس', 'Al-Quds Airport'),
  city(6, 'gaza', 'غزة', 'Gaza', 'palestine', 100),
  city(7, 'ramallah', 'رام الله', 'Ramallah', 'palestine', 110),
  special(8, 'surprise', 'surprise-1', 'مفاجأة', 'Surprise'),
  city(9, 'alquds', 'القدس', 'Al-Quds', 'palestine', 120),

  special(10, 'prison', 'prison', 'في السجن', 'In Prison'),
  city(11, 'venice', 'فينيسيا', 'Venice', 'italy', 130),
  utility(12, 'power-co', 'شركة الكهرباء', 'Power Company'),
  city(13, 'milan', 'ميلان', 'Milan', 'italy', 140),
  city(14, 'rome', 'روما', 'Rome', 'italy', 160),
  airport(15, 'muc-airport', 'مطار ميونخ', 'MUC Airport'),
  city(16, 'frankfurt', 'فرانكفورت', 'Frankfurt', 'germany', 180),
  special(17, 'treasure', 'treasure-2', 'صندوق الكنز', 'Treasure'),
  city(18, 'munich', 'ميونخ', 'Munich', 'germany', 190),
  city(19, 'berlin', 'برلين', 'Berlin', 'germany', 200),

  special(20, 'vacation', 'vacation', 'إجازة', 'Vacation'),
  city(21, 'shenzhen', 'شينزن', 'Shenzhen', 'china', 210),
  special(22, 'surprise', 'surprise-2', 'مفاجأة', 'Surprise'),
  city(23, 'beijing', 'بكين', 'Beijing', 'china', 220),
  city(24, 'shanghai', 'شنغهاي', 'Shanghai', 'china', 240),
  airport(25, 'cdg-airport', 'مطار باريس', 'CDG Airport'),
  city(26, 'lyon', 'ليون', 'Lyon', 'france', 260),
  utility(27, 'water-co', 'شركة المياه', 'Water Company'),
  city(28, 'toulouse', 'تولوز', 'Toulouse', 'france', 270),
  city(29, 'paris', 'باريس', 'Paris', 'france', 280),

  special(30, 'go_to_prison', 'go-to-prison', 'اذهب للسجن', 'Go to Prison'),
  city(31, 'liverpool', 'ليفربول', 'Liverpool', 'uk', 290),
  city(32, 'manchester', 'مانشستر', 'Manchester', 'uk', 300),
  special(33, 'treasure', 'treasure-3', 'صندوق الكنز', 'Treasure'),
  city(34, 'london', 'لندن', 'London', 'uk', 320),
  airport(35, 'jfk-airport', 'مطار JFK', 'JFK Airport'),
  special(36, 'surprise', 'surprise-3', 'مفاجأة', 'Surprise'),
  city(37, 'san-francisco', 'سان فرانسيسكو', 'San Francisco', 'usa', 360),
  special(38, 'tax', 'premium-tax', 'ضريبة فاخرة', 'Premium Tax', { taxAmount: 75 }),
  city(39, 'new-york', 'نيويورك', 'New York', 'usa', 400),
];

export const BOARD_MAPS: Record<BoardMapId, BoardMapDefinition> = {
  bankalhaz_mega: {
    id: 'bankalhaz_mega',
    nameAr: 'بنك الحظ الشاملة (48 خانة)',
    nameEn: 'Bank Al-Haz Mega (48 tiles)',
    descriptionAr: 'تضم فلسطين، مصر (كفر أبو حسين والشرقية والقاهرة)، السعودية، الإمارات، البرازيل، إيطاليا، الصين، فرنسا، بريطانيا وأمريكا',
    descriptionEn: 'Palestine, Egypt (Kafr Abu Hussein, Sharqia, Cairo), Saudi, UAE, Brazil, Italy, China, France, UK & USA',
    sideCount: 11,
    tiles: MEGA_TILES,
  },
  arab_world: {
    id: 'arab_world',
    nameAr: 'العرب والعالم (40 خانة)',
    nameEn: 'Arab & World (40 tiles)',
    descriptionAr: 'خريطة سريعة تضم فلسطين، مصر، السعودية، الإمارات، البرازيل، الصين، بريطانيا وأمريكا',
    descriptionEn: 'Fast 40-tile map with Palestine, Egypt, Saudi Arabia, UAE, Brazil, China, UK & USA',
    sideCount: 9,
    tiles: ARAB_WORLD_TILES,
  },
  classic_palestine: {
    id: 'classic_palestine',
    nameAr: 'الكلاسيكية + فلسطين (40 خانة)',
    nameEn: 'Classic + Palestine (40 tiles)',
    descriptionAr: 'الخريطة الكلاسيكية مع استبدال كامل بدولة فلسطين',
    descriptionEn: 'Classic 40-tile layout featuring Palestine',
    sideCount: 9,
    tiles: CLASSIC_PALESTINE_TILES,
  },
};

export function getMap(mapId: BoardMapId): BoardMapDefinition {
  return BOARD_MAPS[mapId] ?? BOARD_MAPS.bankalhaz_mega;
}
