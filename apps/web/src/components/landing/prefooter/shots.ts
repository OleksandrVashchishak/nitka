export type Shot = {
  id: number;
  src: string;
  width: number;
  height: number;
};

/** Collage from Figma; photos are the inspiration board images (/public/inspiration) */
export const SHOTS: Shot[] = [
  { id: 1, src: "/inspiration/photoshoot-1.jpg", width: 140, height: 153 },
  { id: 2, src: "/inspiration/florals-1.jpg", width: 140, height: 153 },
  { id: 3, src: "/inspiration/photoshoot-2.jpg", width: 140, height: 153 },
  { id: 4, src: "/inspiration/tables-1.jpg", width: 140, height: 91 },
  { id: 5, src: "/inspiration/florals-5.jpg", width: 140, height: 91 },
  { id: 6, src: "/inspiration/arch-1.jpg", width: 140, height: 91 },
  { id: 7, src: "/inspiration/florals-4.jpg", width: 140, height: 91 },
  { id: 8, src: "/inspiration/tables-2.jpg", width: 140, height: 119 },
  { id: 9, src: "/inspiration/photoshoot-3.jpg", width: 140, height: 119 },
  { id: 10, src: "/inspiration/arch-2.jpg", width: 140, height: 184 },
  { id: 11, src: "/inspiration/cake-1.jpg", width: 112, height: 122 },
  { id: 12, src: "/inspiration/photoshoot-4.jpg", width: 93, height: 122 },
  { id: 13, src: "/inspiration/tables-3.jpg", width: 113, height: 127 },
  { id: 14, src: "/inspiration/photoshoot-5.jpg", width: 68, height: 76 },
  { id: 15, src: "/inspiration/florals-2.jpg", width: 68, height: 76 },
  { id: 16, src: "/inspiration/tables-4.jpg", width: 106, height: 76 },
  { id: 17, src: "/inspiration/photoshoot-6.jpg", width: 68, height: 76 },
  { id: 18, src: "/inspiration/florals-3.jpg", width: 102, height: 76 },
];

/** Ids used in the mobile static collage */
export const MOBILE_SHOT_IDS = [15, 5, 4, 9, 18, 10, 14, 8] as const;
