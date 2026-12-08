// Іконки Огляду до весілля: icon-sms.tsx (банер запрошення партнера) і
// public/cabinet/empty/day-plan.svg (порожній план дня).
import Svg, { Path, Rect } from "react-native-svg";

import { brand, cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

/** Vuesax linear `sms` — конверт у банері «Запросіть …». */
export function SmsIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M17 20.5H7C4 20.5 2 19 2 15.5V8.5C2 5 4 3.5 7 3.5H17C20 3.5 22 5 22 8.5V15.5C22 19 20 20.5 17 20.5Z"
        stroke={color}
        strokeWidth={1.5}
        strokeMiterlimit={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M17 9L13.87 11.5C12.84 12.32 11.15 12.32 10.12 11.5L7 9"
        stroke={color}
        strokeWidth={1.5}
        strokeMiterlimit={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Серце в заклику «Тут можна разом контролювати витрати» (Figma heart 1, 18 px). */
export function HeartIcon({ size = 18, color = brand.blaze }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M15.63 3.4575C15.2469 3.07425 14.7921 2.77023 14.2915 2.56281C13.7909 2.35539 13.2544 2.24863 12.7125 2.24863C12.1706 2.24863 11.6341 2.35539 11.1335 2.56281C10.6329 2.77023 10.1781 3.07425 9.795 3.4575L9 4.2525L8.205 3.4575C7.43123 2.68373 6.38177 2.24903 5.2875 2.24903C4.19323 2.24903 3.14377 2.68373 2.37 3.4575C1.59623 4.23127 1.16153 5.28073 1.16153 6.375C1.16153 7.46927 1.59623 8.51873 2.37 9.2925L3.165 10.0875L9 15.9225L14.835 10.0875L15.63 9.2925C16.0132 8.90943 16.3173 8.45461 16.5247 7.95402C16.7321 7.45342 16.8389 6.91687 16.8389 6.375C16.8389 5.83313 16.7321 5.29658 16.5247 4.79598C16.3173 4.29539 16.0132 3.84057 15.63 3.4575Z"
        fill={color}
      />
    </Svg>
  );
}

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
