// Рожеве сяйво вгорі екранів кабінету (Figma: «Ellipse 2» у mobile-* фреймах):
// коло 544×544 зі зсувом -68/-100 від верху екрана, радіальний градієнт
// #FFE2DC → #F3F3F3 з прозорістю 82%. Ставиться першим дитям кореня екрана.
import { StyleSheet } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { cabinet } from "@/theme";

const GLOW = { size: 544, left: -68, top: -100, opacity: 0.82 };
const RADIUS = GLOW.size / 2;

/** `edge` — колір, у який сяйво розтікається по краю кола: має збігатися з фоном екрана, інакше видно дугу. */
export function ScreenGlow({ edge = cabinet.background }: { edge?: string }) {
  return (
    <Svg width={GLOW.size} height={GLOW.size} style={styles.glow} pointerEvents="none">
      <Defs>
        <RadialGradient id="screen-glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={cabinet.screenGlow} />
          <Stop offset="1" stopColor={edge} />
        </RadialGradient>
      </Defs>
      <Circle cx={RADIUS} cy={RADIUS} r={RADIUS} fill="url(#screen-glow)" fillOpacity={GLOW.opacity} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: "absolute",
    left: GLOW.left,
    top: GLOW.top,
  },
});
