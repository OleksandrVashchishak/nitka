// Іконки з apps/web/src/components/inspiration-icons.tsx.
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { brand, cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

export function PlusIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path d="M8 3.333v9.334M3.333 8h9.334" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function SlideChevronIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path d="M7.5 4.167 13.333 10 7.5 15.833" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ShareNodesIcon({ size = 18, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Circle cx={13.5} cy={3.75} r={2.25} stroke={color} strokeWidth={1.5} />
      <Circle cx={4.5} cy={9} r={2.25} stroke={color} strokeWidth={1.5} />
      <Circle cx={13.5} cy={14.25} r={2.25} stroke={color} strokeWidth={1.5} />
      <Path d="M6.45 8.1 11.55 4.65M6.45 9.9l5.1 3.45" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

/** Чорне коло з лаймовим «+» — «Додати зображення» в шапці дошки. */
export function BoardFabIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Rect width={36} height={36} rx={18} fill={brand.ink} />
      <Path d="M18 24V12M12 18H24" stroke={brand.lime} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
