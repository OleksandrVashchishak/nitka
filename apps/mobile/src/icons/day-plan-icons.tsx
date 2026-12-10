// day-plan/day-plan-icons.tsx: ручка перетягування, олівець, плюс у колі, «Поділитися».
import Svg, { Circle, Path } from "react-native-svg";

import { cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

const GRIP_DOTS = [3.5, 8, 12.5].flatMap((cy) => [5.5, 10.5].map((cx) => ({ cx, cy })));

export function GripIcon({ size = 16, color = cabinet.dayPlanGrip }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      {GRIP_DOTS.map(({ cx, cy }) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.25} fill={color} />
      ))}
    </Svg>
  );
}

export function PencilIcon({ size = 20, color = cabinet.icon }: IconProps) {
  const line = {
    stroke: color,
    strokeWidth: 1.5,
    strokeMiterlimit: 10,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        {...line}
        d="M11.0495 3.00002L4.2078 10.2417C3.94947 10.5167 3.69947 11.0584 3.64947 11.4334L3.34114 14.1333C3.2328 15.1083 3.9328 15.775 4.89947 15.6084L7.5828 15.15C7.9578 15.0834 8.4828 14.8084 8.74114 14.525L15.5828 7.28335C16.7661 6.03335 17.2995 4.60835 15.4578 2.86668C13.6245 1.14168 12.2328 1.75002 11.0495 3.00002Z"
      />
      <Path {...line} d="M9.9082 4.20898C10.2665 6.50898 12.1332 8.26732 14.4499 8.50065" />
      <Path {...line} d="M2.5 18.334H17.5" />
    </Svg>
  );
}

export function PlusCircleIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Circle cx={10} cy={10} r={9.25} stroke={color} strokeWidth={1.5} />
      <Path d="M10 6.5v7M6.5 10h7" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function ShareNodesIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Circle cx={13.5} cy={4.5} r={2} stroke={color} strokeWidth={1.5} />
      <Circle cx={4.5} cy={9} r={2} stroke={color} strokeWidth={1.5} />
      <Circle cx={13.5} cy={13.5} r={2} stroke={color} strokeWidth={1.5} />
      <Path d="M6.2 8.1 11.8 5.4M6.2 9.9 11.8 12.6" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

/** Поле «Час»: годинник у стилі календаря поля «Дата» (vuesax linear, штрих 1.5). */
export function ClockIcon({ size = 18, color = cabinet.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 12C22 17.52 17.52 22 12 22C6.48 22 2 17.52 2 12C2 6.48 6.48 2 12 2C17.52 2 22 6.48 22 12Z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M15.71 15.18L12.61 13.33C12.07 13.01 11.63 12.24 11.63 11.61V7.51"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
