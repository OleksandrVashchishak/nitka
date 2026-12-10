// Іконки розсадки: силуети форматів столів (FormatIcon* у seating-wizard.tsx вебу, артборд 140×70)
// і позначки статусу в меню гостя (seating-plan-popovers.tsx).
import type { ReactElement } from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import type { SeatingFormatId } from "@/lib/seating-draft";
import { brand, cabinet } from "@/theme";

const W = 140;
const H = 70;
const LINE = 0.8;
const CHAIR_LINE = 0.6;
const FILL = cabinet.surface;

function ChairH({ x, y, color }: { x: number; y: number; color: string }) {
  return <Rect x={x} y={y} width={3.4} height={2.9} rx={1.2} fill={FILL} stroke={color} strokeWidth={CHAIR_LINE} />;
}

function ChairV({ x, y, color }: { x: number; y: number; color: string }) {
  return <Rect x={x} y={y} width={2.9} height={3.4} rx={1.2} fill={FILL} stroke={color} strokeWidth={CHAIR_LINE} />;
}

type RoundProps = { cx: number; cy: number; r: number; chairs: [number, number][]; color: string };

function RoundTable({ cx, cy, r, chairs, color }: RoundProps) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={FILL} stroke={color} strokeWidth={LINE} />
      {chairs.map(([x, y]) => (
        <ChairH key={`${x}-${y}`} x={x} y={y} color={color} />
      ))}
    </G>
  );
}

type LongProps = { x: number; y: number; w: number; h: number; seatXs: number[]; color: string };

const LONG_GAP = 2.7;

function LongTable({ x, y, w, h, seatXs, color }: LongProps) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={1.1} fill={FILL} stroke={color} strokeWidth={LINE} />
      {seatXs.map((sx) => (
        <G key={sx}>
          <ChairH x={sx} y={y - LONG_GAP - 2.9} color={color} />
          <ChairH x={sx} y={y + h + LONG_GAP} color={color} />
        </G>
      ))}
    </G>
  );
}

function FormatRound({ color }: { color: string }) {
  return (
    <>
      <RoundTable cx={45.39} cy={23.75} r={7.6} color={color} chairs={[[43.69, 10.3], [54.09, 16.3], [54.09, 28.3], [43.69, 34.3], [33.3, 28.3], [33.3, 16.3]]} />
      <RoundTable cx={95.39} cy={20.75} r={7.6} color={color} chairs={[[93.69, 7.3], [104.09, 13.3], [104.09, 25.3], [93.69, 31.3], [83.3, 25.3], [83.3, 13.3]]} />
      <RoundTable cx={70.39} cy={48.75} r={7.6} color={color} chairs={[[68.69, 35.3], [79.09, 41.3], [79.09, 53.3], [68.69, 59.3], [58.3, 53.3], [58.3, 41.3]]} />
    </>
  );
}

const LONG_XS = [25.52, 37.75, 49.97, 62.19, 74.41, 86.63, 98.86, 111.08];

function FormatLong({ color }: { color: string }) {
  return (
    <>
      {[8.4, 30.4, 52.4].map((y) => (
        <LongTable key={y} x={15.4} y={y} w={109.2} h={5.2} seatXs={LONG_XS} color={color} />
      ))}
    </>
  );
}

function FormatMixed({ color }: { color: string }) {
  return (
    <>
      <LongTable x={21.4} y={12.9} w={44.2} h={4.2} seatXs={[28.3, 37.3, 46.3, 55.3]} color={color} />
      <LongTable x={74.4} y={12.9} w={44.2} h={4.2} seatXs={[81.3, 90.3, 99.3, 108.3]} color={color} />
      <RoundTable cx={35} cy={42} r={6.6} color={color} chairs={[[33.3, 29.55], [42.83, 35.05], [42.83, 46.05], [33.3, 51.55], [23.78, 46.05], [23.78, 35.05]]} />
      <RoundTable cx={70} cy={48} r={6.6} color={color} chairs={[[68.3, 35.55], [77.83, 41.05], [77.83, 52.05], [68.3, 57.55], [58.78, 52.05], [58.78, 41.05]]} />
      <RoundTable cx={105} cy={42} r={6.6} color={color} chairs={[[103.3, 29.55], [112.83, 35.05], [112.83, 46.05], [103.3, 51.55], [93.78, 46.05], [93.78, 35.05]]} />
    </>
  );
}

function FormatP({ color }: { color: string }) {
  const outer = [20.3, 28.3, 36.3, 44.3, 52.3];
  const inner = [28.3, 36.3, 44.3, 52.3];
  return (
    <>
      <Rect x={45.4} y={14.4} width={48.2} height={5.2} rx={1.6} fill={FILL} stroke={color} strokeWidth={LINE} />
      <Rect x={44.9} y={14.4} width={5.2} height={47.2} rx={1.1} fill={FILL} stroke={color} strokeWidth={LINE} />
      <Rect x={88.9} y={14.4} width={5.2} height={47.2} rx={1.1} fill={FILL} stroke={color} strokeWidth={LINE} />
      {[50.3, 61.55, 72.8, 84.05].map((x) => (
        <ChairH key={`t-${x}`} x={x} y={9.3} color={color} />
      ))}
      {outer.map((y) => (
        <ChairV key={`lo-${y}`} x={39.3} y={y} color={color} />
      ))}
      {inner.map((y) => (
        <ChairV key={`li-${y}`} x={52.8} y={y} color={color} />
      ))}
      {inner.map((y) => (
        <ChairV key={`ri-${y}`} x={83.3} y={y} color={color} />
      ))}
      {outer.map((y) => (
        <ChairV key={`ro-${y}`} x={96.8} y={y} color={color} />
      ))}
    </>
  );
}

function FormatT({ color }: { color: string }) {
  const side = [24.3, 32.3, 40.3, 48.3, 56.3];
  return (
    <>
      <Rect x={28.4} y={9.4} width={86.2} height={5.2} rx={1.6} fill={FILL} stroke={color} strokeWidth={LINE} />
      <Rect x={67.4} y={18.4} width={5.2} height={47.2} rx={1.1} fill={FILL} stroke={color} strokeWidth={LINE} />
      {[32.3, 42.3, 53.3, 63.3, 74.3, 84.3, 95.3, 106.3].map((x) => (
        <ChairH key={`t-${x}`} x={x} y={4.3} color={color} />
      ))}
      {side.map((y) => (
        <ChairV key={`l-${y}`} x={61.8} y={y} color={color} />
      ))}
      {side.map((y) => (
        <ChairV key={`r-${y}`} x={75.3} y={y} color={color} />
      ))}
    </>
  );
}

const FORMAT_ART: Record<SeatingFormatId, (props: { color: string }) => ReactElement> = {
  round: FormatRound,
  long: FormatLong,
  mixed: FormatMixed,
  "p-shape": FormatP,
  "t-shape": FormatT,
};

export function SeatingFormatIcon({ format, color, width = W }: { format: SeatingFormatId; color: string; width?: number }) {
  const Art = FORMAT_ART[format];
  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} fill="none">
      <Art color={color} />
    </Svg>
  );
}

/** Гість прийде (RsvpYesIcon). */
export function SeatRsvpYesIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Circle cx={8} cy={8} r={8} fill={cabinet.seatRsvpYes} />
      <Path d="M4.8 8.2 6.9 10.2 11.2 5.8" stroke={cabinet.surface} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Відповіді ще немає (ClockIcon). */
export function SeatClockIcon({ size = 14 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <Circle cx={7} cy={7} r={5.25} stroke={cabinet.seatRsvpPending} strokeWidth={1.3} />
      <Path d="M7 4.2V7l1.8 1.2" stroke={cabinet.seatRsvpPending} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

/** Підтвердив прихід — у списку гостей плану (SeatedStatusIcon у seating-plan.tsx). */
export function PlanSeatedIcon() {
  return (
    <Svg width={13} height={13} viewBox="0 0 13 13" fill="none">
      <Circle cx={6.5} cy={6.5} r={6} stroke={cabinet.seatPlanSeated} />
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.77976 4.08567C9.00861 4.24021 9.06886 4.551 8.91433 4.77985L6.21332 8.77981C6.12592 8.90925 5.98306 8.9904 5.82713 8.9992C5.67119 9.008 5.5201 8.94343 5.4187 8.82465L4.11974 7.3032C3.94045 7.09318 3.96534 6.77759 4.17535 6.59829C4.38537 6.41899 4.70096 6.44389 4.88026 6.6539L5.75242 7.67546L8.08559 4.22024C8.24012 3.99139 8.55091 3.93114 8.77976 4.08567Z"
        fill={cabinet.seatPlanSeated}
      />
    </Svg>
  );
}

/** Ще немає відповіді — у списку гостей плану (PendingStatusIcon у seating-plan.tsx). */
export function PlanPendingIcon() {
  return (
    <Svg width={14} height={15} viewBox="0 0 14 15" fill="none">
      <Path
        d="M7 4.4V8L9.4 9.2M13 8C13 11.3137 10.3137 14 7 14C3.68629 14 1 11.3137 1 8C1 4.68629 3.68629 2 7 2C10.3137 2 13 4.68629 13 8Z"
        stroke={cabinet.seatPlanPending}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ───────── План: «Додати стіл», олівець груп, шеврон рядка столу (seating-plan.tsx)

export function PlanAddIcon({ color = cabinet.surface }: { color?: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Circle cx={8} cy={8} r={7} stroke={color} strokeWidth={1.3} />
      <Path d="M8 5v6M5 8h6" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

export function PlanPencilIcon({ color = cabinet.text }: { color?: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path
        d="M8.66602 13.9985H13.9998M14.1158 4.54023C14.4683 4.18785 14.6664 3.70989 14.6664 3.21149C14.6665 2.71309 14.4685 2.23508 14.1161 1.88261C13.7637 1.53014 13.2857 1.33209 12.7872 1.33203C12.2888 1.33197 11.8107 1.5299 11.4582 1.88228L2.5601 10.7815C2.4053 10.9358 2.29082 11.1258 2.22673 11.3348L1.34599 14.2361C1.32876 14.2937 1.32746 14.355 1.34222 14.4133C1.35699 14.4716 1.38727 14.5249 1.42986 14.5674C1.47245 14.6099 1.52575 14.6401 1.58412 14.6548C1.64248 14.6694 1.70373 14.668 1.76136 14.6507L4.66362 13.7707C4.87242 13.7072 5.06244 13.5935 5.217 13.4394L14.1158 4.54023Z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PlanChevronRightIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path d="M6 3.5 10.5 8 6 12.5" stroke={cabinet.seatPlanChevron} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** «Назад» редактора іменних карток (BackIcon у name-cards-design.tsx: стрілка 18×18). */
export function NameCardsBackIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <Path d="M14 9H4m0 0 4.5-4.5M4 9l4.5 4.5" stroke={cabinet.text} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Шеврон «Подивитись» (ViewChevronIcon у name-cards-design.tsx). */
export function NameCardsViewChevronIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
      <Path d="M5 3.5 9 7l-4 3.5" stroke={cabinet.seatPlanChevron} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Значок столу в табі «Столи»: стіл згори (лайм) зі стільцями довкола. */
export type TableListShape = "round" | "long" | "presidium";

const LIST_ICON = 28;
const LIST_CHAIR_R = 1.7;
const ROUND_CHAIRS = 6;

export function TableListIcon({ shape }: { shape: TableListShape }) {
  return (
    <Svg width={LIST_ICON} height={LIST_ICON} viewBox="0 0 28 28" fill="none">
      {listChairs(shape).map(([cx, cy]) => (
        <Circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={LIST_CHAIR_R}
          fill={cabinet.surface}
          stroke={cabinet.seatPlanCount}
          strokeWidth={1}
        />
      ))}
      {shape === "round" ? (
        <Circle cx={14} cy={14} r={7} fill={brand.lime} stroke={brand.ink} strokeWidth={1.2} />
      ) : (
        <Rect
          x={5}
          y={shape === "presidium" ? 12 : 10}
          width={18}
          height={8}
          rx={2.5}
          fill={brand.lime}
          stroke={brand.ink}
          strokeWidth={1.2}
        />
      )}
    </Svg>
  );
}

function listChairs(shape: TableListShape): [number, number][] {
  if (shape === "round") {
    return Array.from({ length: ROUND_CHAIRS }, (_, i) => {
      const a = (i / ROUND_CHAIRS) * Math.PI * 2 - Math.PI / 2;
      return [Math.round((14 + 11 * Math.cos(a)) * 10) / 10, Math.round((14 + 11 * Math.sin(a)) * 10) / 10];
    });
  }
  const xs = [8.5, 14, 19.5];
  if (shape === "presidium") return xs.map((x) => [x, 8]);
  return [...xs.map((x): [number, number] => [x, 6]), ...xs.map((x): [number, number] => [x, 22])];
}

type StepIconProps = { size?: number; color?: string };

/** «−» / «+» у степерах картки столу (крісла). */
export function StepMinusIcon({ size = 18, color = cabinet.text }: StepIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path d="M4 9h10" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function StepPlusIcon({ size = 18, color = cabinet.text }: StepIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path d="M9 4v10M4 9h10" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

/** Поворот столу: проти / за годинниковою стрілкою. */
export function RotateIcon({ size = 18, color = cabinet.text, clockwise = true }: StepIconProps & { clockwise?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none" style={clockwise ? undefined : { transform: [{ scaleX: -1 }] }}>
      <Path d="M14.5 9a5.5 5.5 0 1 1-1.61-3.89" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M13.5 2.5v3h-3" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
