// Іконки списків кабінету (крок 1.5). Джерела у вебі: cabinet-search.tsx (IconSearch),
// cabinet-task-icons.tsx (IconQuickAdd, IconFilters), icon-more.tsx, icon-baby.tsx,
// icon-close.tsx, ui/select.tsx (SelectChevron), StatusIcon з guests-page.tsx.
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { brand, cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

export function SearchIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M14.0001 14.0001L11.1068 11.1068M12.6667 7.33333C12.6667 10.2789 10.2789 12.6667 7.33333 12.6667C4.38781 12.6667 2 10.2789 2 7.33333C2 4.38781 4.38781 2 7.33333 2C10.2789 2 12.6667 4.38781 12.6667 7.33333Z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Іскри — «розумне планування». */
export function SparklesIcon({ size = 18, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10 3.5L11.7 8.3L16.5 10L11.7 11.7L10 16.5L8.3 11.7L3.5 10L8.3 8.3L10 3.5Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M18 14.5L18.8 16.7L21 17.5L18.8 18.3L18 20.5L17.2 18.3L15 17.5L17.2 16.7L18 14.5Z" fill={color} />
    </Svg>
  );
}

/** Чорне коло + лаймовий плюс (Figma QuickAdd). */
export function QuickAddIcon({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Rect width={36} height={36} rx={18} fill={brand.ink} />
      <Path d="M18 24V12" stroke={brand.lime} strokeWidth={1.5} strokeLinecap="round" />
      <Path d="M12 18H24" stroke={brand.lime} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function FiltersIcon({ size = 14, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path d="M2 4h5.5M10.5 4H14M2 8h9M14 8h0M2 12h3.5M8.5 12H14" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Circle cx={9} cy={4} r={1.4} fill={color} />
      <Circle cx={12.5} cy={8} r={1.4} fill={color} />
      <Circle cx={7} cy={12} r={1.4} fill={color} />
    </Svg>
  );
}

export function MoreIcon({ size = 20, color = cabinet.text }: IconProps) {
  const dot = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path {...dot} d="M10.0003 10.8327C10.4606 10.8327 10.8337 10.4596 10.8337 9.99935C10.8337 9.53911 10.4606 9.16602 10.0003 9.16602C9.54009 9.16602 9.16699 9.53911 9.16699 9.99935C9.16699 10.4596 9.54009 10.8327 10.0003 10.8327Z" />
      <Path {...dot} d="M15.8333 10.8327C16.2936 10.8327 16.6667 10.4596 16.6667 9.99935C16.6667 9.53911 16.2936 9.16602 15.8333 9.16602C15.3731 9.16602 15 9.53911 15 9.99935C15 10.4596 15.3731 10.8327 15.8333 10.8327Z" />
      <Path {...dot} d="M4.16634 10.8327C4.62658 10.8327 4.99967 10.4596 4.99967 9.99935C4.99967 9.53911 4.62658 9.16602 4.16634 9.16602C3.7061 9.16602 3.33301 9.53911 3.33301 9.99935C3.33301 10.4596 3.7061 10.8327 4.16634 10.8327Z" />
    </Svg>
  );
}

export function BabyIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M6.66632 10.6669C6.99968 10.8669 7.46637 11.0002 7.99973 11.0002C8.5331 11.0002 8.99979 10.8669 9.33315 10.6669M9.99985 8.00013H10.0065M12.9203 4.54206C13.3878 5.22167 13.7101 5.99035 13.8671 6.80011C14.0925 6.90929 14.2826 7.07976 14.4157 7.292C14.5487 7.50424 14.6193 7.74965 14.6193 8.00013C14.6193 8.25061 14.5487 8.49603 14.4157 8.70827C14.2826 8.9205 14.0925 9.09098 13.8671 9.20016C13.5792 10.5425 12.8398 11.7456 11.7721 12.6086C10.7044 13.4716 9.37297 13.9424 8.00006 13.9424C6.62715 13.9424 5.29576 13.4716 4.22805 12.6086C3.16033 11.7456 2.42087 10.5425 2.13305 9.20016C1.90761 9.09098 1.71748 8.9205 1.58445 8.70827C1.45142 8.49603 1.38086 8.25061 1.38086 8.00013C1.38086 7.74965 1.45142 7.50424 1.58445 7.292C1.71748 7.07976 1.90761 6.90929 2.13305 6.80011C2.40924 5.44708 3.14371 4.23073 4.21252 3.35627C5.28134 2.48182 6.61909 2.00279 8.00006 2C9.33347 2 10.3335 2.73335 10.3335 3.6667C10.3335 4.60006 9.73349 5.33341 9.00012 5.33341C8.46675 5.33341 8.00006 5.06673 8.00006 4.66673M5.99962 8.00013H6.00629"
        stroke={color}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CloseIcon({ size = 18, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Line x1={5.06} y1={4} x2={18.14} y2={17.08} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={4} y1={14.94} x2={17.08} y2={1.86} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function ChevronDownIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path d="M2 5L8 11L14 5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Галочка — як у StatusIcon «yes»; також позначка обраного варіанта в шторці-селекті. */
export function CheckIcon({ size = 14, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path fill={color} d="M6.2 11.4 2.8 8l1.1-1.1 2.3 2.3 5-5L12.3 5z" />
    </Svg>
  );
}

export type RsvpTone = "yes" | "no" | "maybe" | "pending";

export function RsvpStatusIcon({ tone, color, size = 14 }: { tone: RsvpTone; color: string; size?: number }) {
  if (tone === "yes") return <CheckIcon size={size} color={color} />;
  if (tone === "no") {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Path
          fill={color}
          d="M4.2 3.1 3.1 4.2 6.9 8l-3.8 3.8 1.1 1.1L8 9.1l3.8 3.8 1.1-1.1L9.1 8l3.8-3.8-1.1-1.1L8 6.9 4.2 3.1z"
        />
      </Svg>
    );
  }
  if (tone === "maybe") {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <Circle cx={8} cy={8} r={6} stroke={color} strokeWidth={1.5} />
        <Path d="M6.2 6.2a1.8 1.8 0 1 1 2.5 1.6c-.5.3-.9.7-.9 1.4" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Circle cx={8} cy={11.4} r={0.9} fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Circle cx={8} cy={8} r={6} stroke={color} strokeWidth={1.5} />
      <Path d="M8 4.5V8l2.2 1.4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}
