// Іконки Огляду до весілля: public/cabinet/empty/day-plan.svg (порожній план дня).
import Svg, { Path, Rect } from "react-native-svg";

import { brand, cabinet } from "@/theme";

/** Календар у лаймовому колі — порожній «План весільного дня». */
export function DayPlanEmptyIcon({ size = 48 }: { size?: number }) {
  const stroke = { stroke: cabinet.icon, strokeWidth: 1.5, strokeMiterlimit: 10, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const dot = { stroke: cabinet.icon, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect width={48} height={48} rx={24} fill={brand.lime} />
      <Path d="M20 14V17" {...stroke} />
      <Path d="M28 14V17" {...stroke} />
      <Path d="M15.5 21.0898H32.5" {...stroke} />
      <Path
        d="M33 20.5V29C33 32 31.5 34 28 34H20C16.5 34 15 32 15 29V20.5C15 17.5 16.5 15.5 20 15.5H28C31.5 15.5 33 17.5 33 20.5Z"
        {...stroke}
      />
      <Path d="M23.9955 25.7002H24.0045" {...dot} />
      <Path d="M20.2943 25.7002H20.3033" {...dot} />
      <Path d="M20.2943 28.7002H20.3033" {...dot} />
    </Svg>
  );
}
