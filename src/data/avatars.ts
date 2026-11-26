export interface AvatarColorOption {
  id: string;
  hex: string;
  highlight: string;
  name: string;
}

export const AVATAR_COLORS: AvatarColorOption[] = [
  { id: 'lime', hex: '#b4d455', highlight: '#d4ec85', name: 'Lime' },
  { id: 'gold', hex: '#f6c338', highlight: '#ffe07d', name: 'Gold' },
  { id: 'orange', hex: '#f57c2d', highlight: '#ffa86b', name: 'Orange' },
  { id: 'red', hex: '#c94a4a', highlight: '#ea7a7a', name: 'Red' },
  { id: 'sky', hex: '#5d9cec', highlight: '#93c1fb', name: 'Sky Blue' },
  { id: 'cyan', hex: '#7ce0f3', highlight: '#b5f1fc', name: 'Cyan' },
  { id: 'teal', hex: '#009688', highlight: '#4db6ac', name: 'Teal' },
  { id: 'green', hex: '#5cd65c', highlight: '#93ed93', name: 'Green' },
  { id: 'brown', hex: '#9e7356', highlight: '#c49d82', name: 'Brown' },
  { id: 'magenta', hex: '#b52686', highlight: '#dc63b4', name: 'Magenta' },
  { id: 'pink', hex: '#f46b94', highlight: '#ffa1bd', name: 'Pink' },
  { id: 'blue', hex: '#3b82f6', highlight: '#7bb0ff', name: 'Royal Blue' },
];

export function getAvatarColor(colorId: string): AvatarColorOption {
  return AVATAR_COLORS.find((c) => c.id === colorId) ?? AVATAR_COLORS[4];
}
