import { BoardMapDefinition, BoardMapId, FlagCode, TileData } from '@/types/game';

const RENT_BY_PRICE: Record<
  number,
  { house: number; rents: [number, number, number, number, number, number] }
> = {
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
  340: { house: 200, rents: [32, 165, 485, 1070, 1270, 1470] },
  350: { house: 200, rents: [33, 170, 495, 1090, 1290, 1490] },
  360: { house: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  370: { house: 200, rents: [40, 185, 540, 1200, 1450, 1700] },
  400: { house: 200, rents: [50, 200, 600, 1400, 1700, 2000] },
};

const COUNTRY_META: Record<
  string,
  { name: string; color: string; flagCode: FlagCode }
> = {
  brazil: { name: 'Brazil', color: '#22c55e', flagCode: 'BR' },
  palestine: { name: 'Palestine', color: '#10b981', flagCode: 'PS' },
  egypt: { name: 'Egypt', color: '#eab308', flagCode: 'EG' },
  saudi: { name: 'Saudi Arabia', color: '#16a34a', flagCode: 'SA' },
  uae: { name: 'UAE', color: '#f97316', flagCode: 'AE' },
  italy: { name: 'Italy', color: '#06b6d4', flagCode: 'IT' },
  germany: { name: 'Germany', color: '#f59e0b', flagCode: 'DE' },
  china: { name: 'China', color: '#ef4444', flagCode: 'CN' },
  france: { name: 'France', color: '#6366f1', flagCode: 'FR' },
  uk: { name: 'UK', color: '#ec4899', flagCode: 'GB' },
  usa: { name: 'USA', color: '#38bdf8', flagCode: 'US' },
};

function city(
  index: number,
  id: string,
  name: string,
  countryId: keyof typeof COUNTRY_META,
  price: number
): TileData {
  const meta = COUNTRY_META[countryId];
  const tier = RENT_BY_PRICE[price] ?? RENT_BY_PRICE[200];
  return {
    id,
    index,
    type: 'property',
    name,
    countryId,
    countryName: meta.name,
    color: meta.color,
    flagCode: meta.flagCode,
    price,
    houseCost: tier.house,
    hotelCost: tier.house,
    rents: tier.rents,
  };
}

function airport(index: number, id: string, name: string): TileData {
  return {
    id,
    index,
    type: 'airport',
    name,
    price: 200,
    color: '#60a5fa',
  };
}

function utility(index: number, id: string, name: string): TileData {
  return {
    id,
    index,
    type: 'utility',
    name,
    price: 150,
    color: '#22d3ee',
  };
}

function special(index: number, type: TileData['type'], id: string, name: string): TileData {
  return { id, index, type, name };
}

/**
 * 48-tile Mega Map (Default):
 * Egypt (Kafr Abu Hussein $310, Sharqia $330, Cairo $350) is in the top tier alongside UK & USA!
 */
const MEGA_TILES: TileData[] = [
  special(0, 'start', 'start', 'START'),
  // Top side (1..11)
  city(1, 'salvador', 'Salvador', 'brazil', 60),
  city(2, 'rio', 'Rio', 'brazil', 60),
  special(3, 'treasure', 'treasure-1', 'Treasure'),
  city(4, 'gaza', 'Gaza', 'palestine', 100),
  city(5, 'ramallah', 'Ramallah', 'palestine', 110),
  city(6, 'alquds', 'Al-Quds', 'palestine', 120),
  airport(7, 'quds-airport', 'Al-Quds Airport'),
  special(8, 'tax', 'mystery-tax-1', 'Mystery Tax'),
  city(9, 'venice', 'Venice', 'italy', 130),
  city(10, 'milan', 'Milan', 'italy', 140),
  city(11, 'rome', 'Rome', 'italy', 150),

  // Corner Top-Right (12)
  special(12, 'prison', 'prison', 'In Prison'),

  // Right side (13..23)
  city(13, 'dammam', 'Dammam', 'saudi', 160),
  utility(14, 'power-co', 'Power Company'),
  city(15, 'jeddah', 'Jeddah', 'saudi', 170),
  city(16, 'riyadh', 'Riyadh', 'saudi', 180),
  airport(17, 'cairo-airport', 'Cairo Airport'),
  special(18, 'surprise', 'surprise-1', 'Surprise'),
  city(19, 'sharjah', 'Sharjah', 'uae', 190),
  special(20, 'treasure', 'treasure-2', 'Treasure'),
  city(21, 'abudhabi', 'Abu Dhabi', 'uae', 200),
  city(22, 'dubai', 'Dubai', 'uae', 220),
  special(23, 'surprise', 'surprise-2', 'Surprise'),

  // Corner Bottom-Right (24)
  special(24, 'vacation', 'vacation', 'Vacation'),

  // Bottom side (25..35)
  city(25, 'lyon', 'Lyon', 'france', 220),
  special(26, 'treasure', 'treasure-3', 'Treasure'),
  city(27, 'toulouse', 'Toulouse', 'france', 230),
  utility(28, 'water-co', 'Water Company'),
  city(29, 'paris', 'Paris', 'france', 240),
  airport(30, 'dubai-airport', 'Dubai Airport'),
  city(31, 'shenzhen', 'Shenzhen', 'china', 250),
  special(32, 'surprise', 'surprise-3', 'Surprise'),
  city(33, 'beijing', 'Beijing', 'china', 260),
  city(34, 'shanghai', 'Shanghai', 'china', 280),
  special(35, 'treasure', 'treasure-4', 'Treasure'),

  // Corner Bottom-Left (36)
  special(36, 'go_to_prison', 'go-to-prison', 'Go to Prison'),

  // Left side (37..47) — Elite expensive side: UK, Egypt & USA!
  city(37, 'liverpool', 'Liverpool', 'uk', 290),
  city(38, 'manchester', 'Manchester', 'uk', 300),
  city(39, 'london', 'London', 'uk', 310),
  special(40, 'surprise', 'surprise-4', 'Surprise'),
  city(41, 'kafr-abu-hussein', 'Kafr Abu Hussein', 'egypt', 320),
  city(42, 'sharqia', 'Sharqia', 'egypt', 330),
  city(43, 'cairo', 'Cairo', 'egypt', 350),
  airport(44, 'jfk-airport', 'JFK Airport'),
  city(45, 'san-francisco', 'San Francisco', 'usa', 370),
  special(46, 'tax', 'mystery-tax-2', 'Mystery Tax'),
  city(47, 'new-york', 'New York', 'usa', 400),
];

/**
 * 40-tile Arab & World Map (9 per side) — Egypt also in elite expensive tier ($310-$350)!
 */
const ARAB_WORLD_TILES: TileData[] = [
  special(0, 'start', 'start', 'START'),
  city(1, 'salvador', 'Salvador', 'brazil', 60),
  special(2, 'treasure', 'treasure-1', 'Treasure'),
  city(3, 'rio', 'Rio', 'brazil', 60),
  special(4, 'tax', 'mystery-tax-1', 'Mystery Tax'),
  airport(5, 'quds-airport', 'Al-Quds Airport'),
  city(6, 'gaza', 'Gaza', 'palestine', 100),
  city(7, 'ramallah', 'Ramallah', 'palestine', 110),
  special(8, 'surprise', 'surprise-1', 'Surprise'),
  city(9, 'alquds', 'Al-Quds', 'palestine', 120),

  special(10, 'prison', 'prison', 'In Prison'),
  city(11, 'dammam', 'Dammam', 'saudi', 140),
  utility(12, 'power-co', 'Power Company'),
  city(13, 'jeddah', 'Jeddah', 'saudi', 150),
  city(14, 'riyadh', 'Riyadh', 'saudi', 160),
  airport(15, 'cairo-airport', 'Cairo Airport'),
  city(16, 'sharjah', 'Sharjah', 'uae', 180),
  special(17, 'treasure', 'treasure-2', 'Treasure'),
  city(18, 'abudhabi', 'Abu Dhabi', 'uae', 190),
  city(19, 'dubai', 'Dubai', 'uae', 200),

  special(20, 'vacation', 'vacation', 'Vacation'),
  city(21, 'shenzhen', 'Shenzhen', 'china', 210),
  special(22, 'surprise', 'surprise-2', 'Surprise'),
  city(23, 'beijing', 'Beijing', 'china', 220),
  city(24, 'shanghai', 'Shanghai', 'china', 240),
  airport(25, 'dubai-airport', 'Dubai Airport'),
  city(26, 'liverpool', 'Liverpool', 'uk', 260),
  utility(27, 'water-co', 'Water Company'),
  city(28, 'manchester', 'Manchester', 'uk', 280),
  city(29, 'london', 'London', 'uk', 300),

  special(30, 'go_to_prison', 'go-to-prison', 'Go to Prison'),
  city(31, 'kafr-abu-hussein', 'Kafr Abu Hussein', 'egypt', 310),
  city(32, 'sharqia', 'Sharqia', 'egypt', 330),
  special(33, 'treasure', 'treasure-3', 'Treasure'),
  city(34, 'cairo', 'Cairo', 'egypt', 350),
  airport(35, 'jfk-airport', 'JFK Airport'),
  special(36, 'surprise', 'surprise-3', 'Surprise'),
  city(37, 'san-francisco', 'San Francisco', 'usa', 370),
  special(38, 'tax', 'mystery-tax-2', 'Mystery Tax'),
  city(39, 'new-york', 'New York', 'usa', 400),
];

/**
 * 40-tile Classic + Palestine Map:
 */
const CLASSIC_PALESTINE_TILES: TileData[] = [
  special(0, 'start', 'start', 'START'),
  city(1, 'salvador', 'Salvador', 'brazil', 60),
  special(2, 'treasure', 'treasure-1', 'Treasure'),
  city(3, 'rio', 'Rio', 'brazil', 60),
  special(4, 'tax', 'mystery-tax-1', 'Mystery Tax'),
  airport(5, 'quds-airport', 'Al-Quds Airport'),
  city(6, 'gaza', 'Gaza', 'palestine', 100),
  city(7, 'ramallah', 'Ramallah', 'palestine', 110),
  special(8, 'surprise', 'surprise-1', 'Surprise'),
  city(9, 'alquds', 'Al-Quds', 'palestine', 120),

  special(10, 'prison', 'prison', 'In Prison'),
  city(11, 'venice', 'Venice', 'italy', 130),
  utility(12, 'power-co', 'Power Company'),
  city(13, 'milan', 'Milan', 'italy', 140),
  city(14, 'rome', 'Rome', 'italy', 160),
  airport(15, 'muc-airport', 'MUC Airport'),
  city(16, 'frankfurt', 'Frankfurt', 'germany', 180),
  special(17, 'treasure', 'treasure-2', 'Treasure'),
  city(18, 'munich', 'Munich', 'germany', 190),
  city(19, 'berlin', 'Berlin', 'germany', 200),

  special(20, 'vacation', 'vacation', 'Vacation'),
  city(21, 'shenzhen', 'Shenzhen', 'china', 210),
  special(22, 'surprise', 'surprise-2', 'Surprise'),
  city(23, 'beijing', 'Beijing', 'china', 220),
  city(24, 'shanghai', 'Shanghai', 'china', 240),
  airport(25, 'cdg-airport', 'CDG Airport'),
  city(26, 'lyon', 'Lyon', 'france', 260),
  utility(27, 'water-co', 'Water Company'),
  city(28, 'toulouse', 'Toulouse', 'france', 270),
  city(29, 'paris', 'Paris', 'france', 280),

  special(30, 'go_to_prison', 'go-to-prison', 'Go to Prison'),
  city(31, 'liverpool', 'Liverpool', 'uk', 290),
  city(32, 'manchester', 'Manchester', 'uk', 300),
  special(33, 'treasure', 'treasure-3', 'Treasure'),
  city(34, 'london', 'London', 'uk', 320),
  airport(35, 'jfk-airport', 'JFK Airport'),
  special(36, 'surprise', 'surprise-3', 'Surprise'),
  city(37, 'san-francisco', 'San Francisco', 'usa', 360),
  special(38, 'tax', 'mystery-tax-2', 'Mystery Tax'),
  city(39, 'new-york', 'New York', 'usa', 400),
];

type EgyptPlace = readonly [index: number, id: string, name: string];

const EGYPT_GOVERNORATES = [
  {
    id: 'matrouh',
    name: 'مطروح',
    color: '#60a5fa',
    places: [[1, 'matrouh', 'مرسى مطروح'], [3, 'alamein', 'العلمين']],
  },
  {
    id: 'sharqia',
    name: 'الشرقية',
    color: '#f472b6',
    places: [[6, 'kafr-abu-hussein', 'كفر أبو حسين'], [7, 'zagazig', 'الزقازيق']],
  },
  {
    id: 'port-said',
    name: 'بورسعيد',
    color: '#2dd4bf',
    places: [[9, 'port-fouad', 'بورفؤاد'], [11, 'port-said', 'بورسعيد']],
  },
  {
    id: 'qalyubia',
    name: 'القليوبية',
    color: '#a3e635',
    places: [[13, 'banha', 'بنها'], [14, 'obour', 'العبور']],
  },
  {
    id: 'luxor',
    name: 'الأقصر',
    color: '#fbbf24',
    places: [[16, 'luxor', 'الأقصر'], [18, 'armant', 'أرمنت']],
  },
  {
    id: 'aswan',
    name: 'أسوان',
    color: '#c084fc',
    places: [[19, 'aswan', 'أسوان'], [21, 'abu-simbel', 'أبو سمبل']],
  },
  {
    id: 'south-sinai',
    name: 'جنوب سيناء',
    color: '#38bdf8',
    places: [[23, 'sharm-el-sheikh', 'شرم الشيخ'], [24, 'dahab', 'دهب']],
  },
  {
    id: 'red-sea',
    name: 'البحر الأحمر',
    color: '#fb7185',
    places: [[26, 'hurghada', 'الغردقة'], [28, 'safaga', 'سفاجا']],
  },
  {
    id: 'giza',
    name: 'الجيزة',
    color: '#fb923c',
    places: [[29, 'giza', 'الجيزة'], [31, 'sixth-october', '٦ أكتوبر']],
  },
  {
    id: 'alexandria',
    name: 'الإسكندرية',
    color: '#34d399',
    places: [[32, 'alexandria', 'الإسكندرية'], [34, 'borg-el-arab', 'برج العرب']],
  },
  {
    id: 'cairo',
    name: 'القاهرة',
    color: '#eab308',
    places: [[37, 'cairo', 'القاهرة'], [39, 'new-cairo', 'القاهرة الجديدة']],
  },
] satisfies { id: string; name: string; color: string; places: readonly [EgyptPlace, EgyptPlace] }[];

const EGYPT_PLACES = new Map(
  EGYPT_GOVERNORATES.flatMap((governorate) =>
    governorate.places.map(([index, id, name]) => [index, {
      id,
      name,
      countryId: `eg-${governorate.id}`,
      countryName: governorate.name,
      color: governorate.color,
      flagCode: 'EG' as const,
    }] as const)
  )
);

const EGYPT_AIRPORTS: Record<number, { id: string; name: string }> = {
  5: { id: 'cairo-airport', name: 'مطار القاهرة' },
  15: { id: 'borg-el-arab-airport', name: 'مطار برج العرب' },
  25: { id: 'hurghada-airport', name: 'مطار الغردقة' },
  35: { id: 'sharm-el-sheikh-airport', name: 'مطار شرم الشيخ' },
};

const EGYPT_TILES: TileData[] = CLASSIC_PALESTINE_TILES.map((tile) => {
  const place = EGYPT_PLACES.get(tile.index);
  if (tile.type === 'property' && place) return { ...tile, ...place };
  if (tile.type === 'airport') return { ...tile, ...EGYPT_AIRPORTS[tile.index] };
  if (tile.type === 'utility') {
    return { ...tile, name: tile.id === 'power-co' ? 'كهرباء مصر' : 'مياه مصر' };
  }
  return tile;
});

export const BOARD_MAPS: Record<BoardMapId, BoardMapDefinition> = {
  egypt: {
    id: 'egypt',
    name: 'خريطة مصر',
    description: '٤٠ خانة و٤ مطارات. كل محافظة فيها عقارين، وامتلاك الاتنين يفتح البناء.',
    sideCount: 9,
    tiles: EGYPT_TILES,
  },
  bankalhaz_mega: {
    id: 'bankalhaz_mega',
    name: 'Bank Al-Haz Mega (48 tiles)',
    description:
      'Palestine, Egypt (Kafr Abu Hussein, Sharqia, Cairo - Elite Tier), Saudi Arabia, UAE, Brazil, Italy, France, China, UK & USA',
    sideCount: 11,
    tiles: MEGA_TILES,
  },
  arab_world: {
    id: 'arab_world',
    name: 'Arab & World (40 tiles)',
    description:
      'Fast 40-tile map featuring Palestine, Saudi Arabia, UAE, China, UK, Egypt (Elite Tier) & USA',
    sideCount: 9,
    tiles: ARAB_WORLD_TILES,
  },
  classic_palestine: {
    id: 'classic_palestine',
    name: 'Classic + Palestine (40 tiles)',
    description: 'Classic 40-tile layout featuring Palestine',
    sideCount: 9,
    tiles: CLASSIC_PALESTINE_TILES,
  },
};

export function getMap(mapId: BoardMapId): BoardMapDefinition {
  return BOARD_MAPS[mapId] ?? BOARD_MAPS.bankalhaz_mega;
}
