// Іконки дій над рядком: icon-trash.tsx, icon-edit.tsx, IconAddCircle (cabinet-task-icons.tsx).
// PhoneIcon / MessageIcon — лише в апці («Подзвонити» / «Написати SMS» у меню підрядника, QA-BUGS №7).
import Svg, { Circle, Path } from "react-native-svg";

import { cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

export function TrashIcon({ size = 18, color = cabinet.text }: IconProps) {
  const line = { stroke: color, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path {...line} d="M14 3.98665C11.78 3.76665 9.54667 3.65332 7.32 3.65332C6 3.65332 4.68 3.71999 3.36 3.85332L2 3.98665" />
      <Path {...line} d="M5.66699 3.31301L5.81366 2.43967C5.92033 1.80634 6.00033 1.33301 7.12699 1.33301H8.87366C10.0003 1.33301 10.087 1.83301 10.187 2.44634L10.3337 3.31301" />
      <Path {...line} d="M12.5669 6.09375L12.1336 12.8071C12.0603 13.8537 12.0003 14.6671 10.1403 14.6671H5.86026C4.00026 14.6671 3.94026 13.8537 3.86693 12.8071L3.43359 6.09375" />
      <Path {...line} d="M6.88672 11H9.10672" />
      <Path {...line} d="M6.33301 8.33301H9.66634" />
    </Svg>
  );
}

export function EditIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 15 15" fill="none">
      <Path
        d="M8.08399 13.4164H13.4178M13.5338 3.9582C13.8863 3.60582 14.0843 3.12786 14.0844 2.62946C14.0845 2.13106 13.8865 1.65304 13.5341 1.30058C13.1817 0.948111 12.7037 0.750063 12.2052 0.75C11.7068 0.749938 11.2287 0.947866 10.8762 1.30024L1.97807 10.1994C1.82326 10.3538 1.70878 10.5438 1.6447 10.7527L0.763958 13.654C0.746726 13.7117 0.745425 13.7729 0.760191 13.8313C0.774958 13.8896 0.805241 13.9428 0.847829 13.9854C0.890417 14.0279 0.943721 14.0581 1.00208 14.0727C1.06045 14.0874 1.1217 14.086 1.17933 14.0687L4.08159 13.1887C4.29039 13.1252 4.4804 13.0114 4.63497 12.8574L13.5338 3.9582Z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function AddCircleIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Circle cx={10} cy={10} r={9.25} stroke={color} strokeWidth={1.5} />
      <Path d="M6 10h8M10 14V6" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

/** Лінія 1.6 px на 16 px, як EditIcon (1.5 на viewBox 15). */
const CONTACT_STROKE = 2.4;

export function PhoneIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"
        stroke={color}
        strokeWidth={CONTACT_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MessageIcon({ size = 16, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z"
        stroke={color}
        strokeWidth={CONTACT_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
