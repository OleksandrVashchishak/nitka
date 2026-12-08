// Весела ілюстрація для огляду після весілля: наречені відпочивають у гамаку між пальмами,
// у нареченої коктейль, над ними сердечка. Малюється SVG, тягнеться на всю ширину картки.
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import { brand, cabinet } from "@/theme";

const VIEW_WIDTH = 340;
const VIEW_HEIGHT = 240;
export const RELAXING_COUPLE_RATIO = VIEW_WIDTH / VIEW_HEIGHT;

const HEART = "M0 3C0-1 5-2 6 2C7-2 12-1 12 3C12 7 6 10 6 11C6 10 0 7 0 3Z";
const LEAF = "M0 0Q20-16 44-4Q22-6 0 0Z";
const LEAF_ANGLES = [-160, -120, -60, -20, 20, 160];

function PalmCrown({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      {LEAF_ANGLES.map((angle, index) => (
        <Path
          key={angle}
          d={LEAF}
          rotation={angle}
          fill={index % 2 ? cabinet.artLeafDark : cabinet.artLeaf}
        />
      ))}
    </G>
  );
}

export function RelaxingCoupleIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} accessibilityLabel="Наречені відпочивають у гамаку">
      <Rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill={cabinet.artSky} />
      <Circle cx={212} cy={42} r={22} fill={brand.lime} />
      <G fill={cabinet.surface}>
        <Ellipse cx={136} cy={30} rx={22} ry={8} />
        <Ellipse cx={150} cy={24} rx={13} ry={8} />
        <Ellipse cx={226} cy={92} rx={18} ry={7} />
      </G>
      <Path d="M0 206Q170 184 340 206L340 240L0 240Z" fill={cabinet.artSand} />

      {/* пальми */}
      <Path d="M58 214Q48 142 70 72" stroke={cabinet.artTrunk} strokeWidth={10} strokeLinecap="round" fill="none" />
      <Path d="M284 214Q294 146 272 80" stroke={cabinet.artTrunk} strokeWidth={10} strokeLinecap="round" fill="none" />
      <PalmCrown x={70} y={72} />
      <PalmCrown x={272} y={80} />

      {/* мотузки гамака */}
      <Path d="M62 112L80 120M280 112L260 120" stroke={brand.inkSoft} strokeWidth={2} strokeLinecap="round" />

      {/* наречений */}
      <Ellipse cx={118} cy={141} rx={14} ry={8} fill={cabinet.artSuit} />
      <Path d="M113 136L118 142L123 136Z" fill={cabinet.surface} />
      <Circle cx={114} cy={126} r={13} fill={cabinet.artSkin} />
      <Path d="M101 125A13 13 0 0 1 127 123Q114 116 101 125Z" fill={cabinet.artHairGroom} />
      <Path d="M107 128q2.5 2 5 0M117 127q2.5 2 5 0" stroke={brand.ink} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Path d="M110 133q4 3 8 0" stroke={brand.ink} strokeWidth={1.4} strokeLinecap="round" fill="none" />

      {/* наречена */}
      <Ellipse cx={147} cy={147} rx={14} ry={8} fill={cabinet.surface} />
      <Path d="M156 152Q166 136 174 118" stroke={cabinet.artSkin} strokeWidth={6} strokeLinecap="round" fill="none" />
      <Circle cx={144} cy={134} r={13} fill={cabinet.artSkin} />
      <Path d="M131 133A13 13 0 0 1 157 131Q150 122 131 133Z" fill={cabinet.artHairBride} />
      <Circle cx={156} cy={122} r={6} fill={cabinet.artHairBride} />
      <Path d="M158 120Q190 126 204 158Q184 150 160 128Z" fill={cabinet.surface} fillOpacity={0.85} />
      <Path d="M137 136q2.5 2 5 0M147 135q2.5 2 5 0" stroke={brand.ink} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Path d="M140 141q4 3 8 0" stroke={brand.ink} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Circle cx={135} cy={139} r={2.5} fill={cabinet.artCheek} />
      <Circle cx={153} cy={138} r={2.5} fill={cabinet.artCheek} />

      {/* коктейль */}
      <Path d="M166 100L184 100L175 111Z" fill={brand.blaze} />
      <Path d="M175 111L175 120M170 120L180 120" stroke={brand.inkSoft} strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx={184} cy={99} r={4.5} fill={brand.olive} />

      {/* гамак */}
      <Path d="M80 120Q170 172 260 120Q170 228 80 120Z" fill={brand.blaze} />
      <Path d="M80 120Q170 190 260 120M80 120Q170 208 260 120" stroke={brand.lime} strokeWidth={3} fill="none" />

      {/* ноги з гамака */}
      <Ellipse cx={232} cy={128} rx={9} ry={5} rotation={-25} origin="232, 128" fill={cabinet.artSuit} />
      <Ellipse cx={246} cy={121} rx={8} ry={4.5} rotation={-35} origin="246, 121" fill={brand.lime} />

      {/* сердечка */}
      <Path d={HEART} transform="translate(150 70) scale(1.1)" fill={brand.blaze} />
      <Path d={HEART} transform="translate(176 54) scale(0.8)" fill={cabinet.artCheek} />
      <Path d={HEART} transform="translate(128 50) scale(0.7)" fill={brand.wine} />
    </Svg>
  );
}
