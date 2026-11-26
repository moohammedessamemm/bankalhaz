export interface AvatarColorOption {
  id: string;
  hex: string;
  highlight: string;
  nameAr: string;
  nameEn: string;
}

export const AVATAR_COLORS: AvatarColorOption[] = [
  { id: 'lime', hex: '#b4d455', highlight: '#d4ec85', nameAr: 'أخضر ليموني', nameEn: 'Lime' },
  { id: 'gold', hex: '#f6c338', highlight: '#ffe07d', nameAr: 'أصفر ذهبي', nameEn: 'Gold' },
  { id: 'orange', hex: '#f57c2d', highlight: '#ffa86b', nameAr: 'برتقالي', nameEn: 'Orange' },
  { id: 'red', hex: '#c94a4a', highlight: '#ea7a7a', nameAr: 'أحمر', nameEn: 'Red' },
  { id: 'sky', hex: '#5d9cec', highlight: '#93c1fb', nameAr: 'أزرق سماوي', nameEn: 'Sky Blue' },
  { id: 'cyan', hex: '#7ce0f3', highlight: '#b5f1fc', nameAr: 'سماوي فاتح', nameEn: 'Cyan' },
  { id: 'teal', hex: '#009688', highlight: '#4db6ac', nameAr: 'تركواز', nameEn: 'Teal' },
  { id: 'green', hex: '#5cd65c', highlight: '#93ed93', nameAr: 'أخضر', nameEn: 'Green' },
  { id: 'brown', hex: '#9e7356', highlight: '#c49d82', nameAr: 'بني', nameEn: 'Brown' },
  { id: 'magenta', hex: '#b52686', highlight: '#dc63b4', nameAr: 'فوشيا', nameEn: 'Magenta' },
  { id: 'pink', hex: '#f46b94', highlight: '#ffa1bd', nameAr: 'وردي', nameEn: 'Pink' },
  { id: 'blue', hex: '#3b82f6', highlight: '#7bb0ff', nameAr: 'أزرق ملكي', nameEn: 'Royal Blue' },
];

export function getAvatarColor(colorId: string): AvatarColorOption {
  return AVATAR_COLORS.find((c) => c.id === colorId) ?? AVATAR_COLORS[4];
}
