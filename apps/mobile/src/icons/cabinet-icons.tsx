// Іконки шапки кабінету: icon-cabinet-back.tsx і дзвіночок з cabinet-notifications.tsx.
import Svg, { Path } from "react-native-svg";

import { cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

export function BackIcon({ size = 20, color = cabinet.icon }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 19 19" fill="none">
      <Path
        d="M11.9141 15.7705L6.7524 10.6088C6.14281 9.99922 6.14281 9.00172 6.7524 8.39214L11.9141 3.23047"
        stroke={color}
        strokeWidth={1.5}
        strokeMiterlimit={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BellIcon({ size = 24, color = cabinet.text, strokeWidth = 1.5 }: IconProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 22" fill="none">
      <Path
        d="M11.48 19.75C11.3023 20.1149 11.0292 20.4212 10.6873 20.6307C10.3454 20.8403 9.9507 20.9443 9.5513 20.9303C9.152 20.9163 8.7655 20.785 8.4388 20.5522C8.1121 20.3194 7.8598 19.9949 7.71 19.62M15.75 6.75C15.75 5.1587 15.1179 3.63258 13.9926 2.50736C12.8674 1.38214 11.3413 0.75 9.75 0.75C8.1587 0.75 6.63258 1.38214 5.50736 2.50736C4.38214 3.63258 3.75 5.1587 3.75 6.75C3.75 13.75 0.75 15.75 0.75 15.75H18.75C18.75 15.75 15.75 13.75 15.75 6.75Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
