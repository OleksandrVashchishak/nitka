// Іконки з smart-planning-wizard.tsx: стрілка «Назад до Завдань», шеврон блоку,
// маленький кошик рядка плану, галочка пройденого кроку.
import Svg, { Path } from "react-native-svg";

import { cabinet } from "@/theme";

type IconProps = { color?: string };

export function PlanBackIcon({ color = cabinet.text }: IconProps) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path d="M6.99982 2.91602L2.91602 6.99982L6.99982 11.0836M2.91602 6.99982H11.0836" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function PlanChevronIcon({ color = cabinet.planIcon }: IconProps) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path d="M4 6L8 10L12 6" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PlanTrashIcon({ color = cabinet.planIcon }: IconProps) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12.25 3.48844C10.3075 3.29594 8.35333 3.19678 6.405 3.19678C5.25 3.19678 4.095 3.25511 2.94 3.37178L1.75 3.48844" />
      <Path d="M4.95801 2.899L5.08634 2.13484C5.17967 1.58067 5.24967 1.1665 6.23551 1.1665H7.76384C8.74968 1.1665 8.82551 1.604 8.91301 2.14067L9.04134 2.899" />
      <Path d="M10.9956 5.33154L10.6164 11.2057C10.5522 12.1215 10.4997 12.8332 8.87224 12.8332H5.12724C3.49974 12.8332 3.44724 12.1215 3.38307 11.2057L3.00391 5.33154" />
      <Path d="M6.02539 9.625H7.96789" />
      <Path d="M5.54199 7.2915H8.45866" />
    </Svg>
  );
}

/** Галочка в кружечку пройденого кроку: 24×24, як у вебі. */
export function PlanStepDoneIcon({ color = cabinet.surface }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M16 9L10.5 14.5L8 12" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}
