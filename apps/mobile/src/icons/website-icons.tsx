// Іконки сайту-запрошення: website-icons.tsx (IconExternalLink, IconLink, IconPencil).
import Svg, { Path } from "react-native-svg";

import { brand, cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

export function ExternalLinkIcon({ size = 14, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M6.5 3.5H3.5A1.5 1.5 0 0 0 2 5v7.5A1.5 1.5 0 0 0 3.5 14H11a1.5 1.5 0 0 0 1.5-1.5V9.5"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <Path
        d="M9.5 2.5H13.5V6.5M13.2 2.8 7 9"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LinkIcon({ size = 14, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M6.5 9.5a3.5 3.5 0 0 0 5 0l1.5-1.5a3.5 3.5 0 0 0-5-5L7.2 3.8"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <Path
        d="M9.5 6.5a3.5 3.5 0 0 0-5 0L3 8a3.5 3.5 0 0 0 5 5l.8-.8"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PencilLineIcon({ size = 14, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M11.2 2.3a1.5 1.5 0 0 1 2.1 2.1L5.5 12.2 2.5 13l.8-3 7.9-7.7Z"
        stroke={color}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Іконки заявки на кастомний дизайн (Figma mobile-editor-design-custom-order).
const STROKE = { strokeWidth: 1.66667, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function SparkleIcon({ size = 17.6, color = brand.blaze }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 17.6 17.6" fill="none">
      <Path
        d="M8.79831 1.4668L10.1916 5.94013L14.665 7.33346L10.1916 8.7268L8.79831 13.2001L7.40497 8.7268L2.93164 7.33346L7.40497 5.94013L8.79831 1.4668Z"
        fill={color}
      />
    </Svg>
  );
}

export function SparklesIcon({ size = 20, color = brand.blaze }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M8.28086 12.9162C8.20647 12.6278 8.05615 12.3646 7.84555 12.154C7.63494 11.9434 7.37176 11.7931 7.08336 11.7187L1.97086 10.4004C1.88364 10.3756 1.80687 10.3231 1.75221 10.2508C1.69754 10.1784 1.66797 10.0902 1.66797 9.99956C1.66797 9.90889 1.69754 9.82069 1.75221 9.74835C1.80687 9.67601 1.88364 9.62348 1.97086 9.59872L7.08336 8.27956C7.37166 8.20523 7.63477 8.05503 7.84537 7.84459C8.05596 7.63414 8.20634 7.37113 8.28086 7.08289L9.5992 1.97039C9.6237 1.88282 9.67618 1.80567 9.74863 1.75072C9.82108 1.69576 9.90951 1.66602 10.0004 1.66602C10.0914 1.66602 10.1798 1.69576 10.2523 1.75072C10.3247 1.80567 10.3772 1.88282 10.4017 1.97039L11.7192 7.08289C11.7936 7.37128 11.9439 7.63447 12.1545 7.84507C12.3651 8.05567 12.6283 8.20599 12.9167 8.28039L18.0292 9.59789C18.1171 9.62214 18.1946 9.67456 18.2499 9.74712C18.3052 9.81968 18.3351 9.90836 18.3351 9.99956C18.3351 10.0908 18.3052 10.1794 18.2499 10.252C18.1946 10.3245 18.1171 10.377 18.0292 10.4012L12.9167 11.7187C12.6283 11.7931 12.3651 11.9434 12.1545 12.154C11.9439 12.3646 11.7936 12.6278 11.7192 12.9162L10.4009 18.0287C10.3764 18.1163 10.3239 18.1934 10.2514 18.2484C10.179 18.3033 10.0905 18.3331 9.99961 18.3331C9.90868 18.3331 9.82025 18.3033 9.7478 18.2484C9.67535 18.1934 9.62287 18.1163 9.59836 18.0287L8.28086 12.9162Z"
        stroke={color}
        {...STROKE}
      />
      <Path d="M16.666 2.5V5.83333" stroke={color} {...STROKE} />
      <Path d="M18.3333 4.16602H15" stroke={color} {...STROKE} />
    </Svg>
  );
}

export function HeartIcon({ size = 20, color = brand.blaze }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M15.8327 11.6667C17.0743 10.45 18.3327 8.99167 18.3327 7.08333C18.3327 5.86776 17.8498 4.70197 16.9903 3.84243C16.1307 2.98289 14.9649 2.5 13.7493 2.5C12.2827 2.5 11.2493 2.91667 9.99935 4.16667C8.74935 2.91667 7.71602 2.5 6.24935 2.5C5.03377 2.5 3.86798 2.98289 3.00844 3.84243C2.1489 4.70197 1.66602 5.86776 1.66602 7.08333C1.66602 9 2.91602 10.4583 4.16602 11.6667L9.99935 17.5L15.8327 11.6667Z"
        stroke={color}
        {...STROKE}
      />
    </Svg>
  );
}

export function ChatIcon({ size = 20, color = brand.blaze }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M6.58268 16.6674C8.17316 17.4832 10.0028 17.7042 11.7418 17.2905C13.4808 16.8768 15.0148 15.8555 16.0675 14.4108C17.1201 12.9661 17.6222 11.1929 17.4832 9.41082C17.3441 7.6287 16.5732 5.95483 15.3092 4.69085C14.0452 3.42687 12.3713 2.6559 10.5892 2.51687C8.80709 2.37784 7.03391 2.8799 5.5892 3.93256C4.14449 4.98523 3.12326 6.51928 2.70953 8.25828C2.29581 9.99729 2.5168 11.8269 3.33268 13.4174L1.66602 18.334L6.58268 16.6674Z"
        stroke={color}
        {...STROKE}
      />
    </Svg>
  );
}
