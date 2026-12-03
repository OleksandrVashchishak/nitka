// Іконки Налаштувань: settings-mobile-icons.tsx, settings-notif-icons.tsx, icon-heart.tsx,
// icon-download.tsx і олівець «Змінити фото» з settings-side-nav.tsx вебу.
import Svg, { Circle, G, Path } from "react-native-svg";

import { cabinet } from "@/theme";

type IconProps = { size?: number; color?: string };

const stroke = (color: string, width = 1.5) => ({
  stroke: color,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export function ProfileIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path {...line} d="M10.23 8.39c-.08-.01-.18-.01-.27 0-1.98-.07-3.56-1.69-3.56-3.69C6.4 2.66 8.05 1 10.1 1c2.04 0 3.7 1.66 3.7 3.7-.01 2-1.58 3.62-3.57 3.69Z" />
      <Path {...line} d="M6.07 11.47c-2.02 1.35-2.02 3.55 0 4.89 2.29 1.53 6.05 1.53 8.34 0 2.02-1.35 2.02-3.55 0-4.89-2.26-1.52-6.02-1.52-8.34 0Z" />
    </Svg>
  );
}

export function ShieldIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path {...line} d="M10 2.75 17 5.42v4.44c0 4.53-2.98 7.29-7 8.89-4.02-1.6-7-4.36-7-8.89V5.42L10 2.75Z" />
      <Path {...line} d="M7.5 10.17 9.2 11.83 13 8.17" />
    </Svg>
  );
}

export function SettingsBellIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path {...line} d="M10.73 16.83a2.25 2.25 0 0 1-3.94 0" />
      <Path {...line} d="M15 7.95c0-1.58-.63-3.09-1.76-4.2A5.9 5.9 0 0 0 9 2.5a5.9 5.9 0 0 0-4.24 1.74A5.94 5.94 0 0 0 3 7.95c0 6.94-3 8.92-3 8.92h18s-3-1.98-3-8.92Z" />
    </Svg>
  );
}

export function LogoutIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path {...line} d="M12.5 6.75 16.25 10.5 12.5 14.25M16.25 10.5H7.25" />
      <Path {...line} d="M7.25 17.25H4.25A1.5 1.5 0 0 1 2.75 15.75V5.25A1.5 1.5 0 0 1 4.25 3.75H7.25" />
    </Svg>
  );
}

export function HeartIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        {...stroke(color)}
        d="M12.62 20.8096C12.28 20.9296 11.72 20.9296 11.38 20.8096C8.48 19.8196 2 15.6896 2 8.68961C2 5.59961 4.49 3.09961 7.56 3.09961C9.38 3.09961 10.99 3.97961 12 5.33961C13.01 3.97961 14.63 3.09961 16.44 3.09961C19.51 3.09961 22 5.59961 22 8.68961C22 15.6896 15.52 19.8196 12.62 20.8096Z"
      />
    </Svg>
  );
}

/** Олівець на кнопці «Змінити фото» (#292D32) */
export function PhotoEditIcon({ size = 20, color = cabinet.icon }: IconProps) {
  const line = { ...stroke(color), strokeMiterlimit: 10 };
  return (
    <Svg width={size} height={size} viewBox="10 10 20 20" fill="none">
      <G>
        <Path {...line} d="M21.0475 13L14.2058 20.2417C13.9475 20.5167 13.6975 21.0584 13.6475 21.4334L13.3392 24.1333C13.2308 25.1083 13.9308 25.775 14.8975 25.6084L17.5808 25.15C17.9558 25.0834 18.4808 24.8084 18.7392 24.525L25.5809 17.2834C26.7642 16.0334 27.2975 14.6084 25.4558 12.8667C23.6225 11.1417 22.2308 11.75 21.0475 13Z" />
        <Path {...line} d="M19.9062 14.209C20.2646 16.509 22.1312 18.2673 24.4479 18.5007" />
        <Path {...line} d="M12.5 28.334H27.5" />
      </G>
    </Svg>
  );
}

export function DownloadIcon({ size = 20, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        {...stroke(color, 1.8)}
        d="M10 2.5v10M13.75 9.25 10 13 6.25 9.25M3.333 14.25v2.083c0 .92.747 1.667 1.667 1.667h10c.92 0 1.667-.747 1.667-1.667V14.25"
      />
    </Svg>
  );
}

export function MailIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = { ...stroke(color), strokeMiterlimit: 10 };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path {...line} d="M17 20.5H7C4 20.5 2 19 2 15.5V8.5C2 5 4 3.5 7 3.5H17C20 3.5 22 5 22 8.5V15.5C22 19 20 20.5 17 20.5Z" />
      <Path {...line} d="M17 9L13.87 11.5C12.84 12.32 11.15 12.32 10.12 11.5L7 9" />
    </Svg>
  );
}

export function PushIcon({ size = 20, color = cabinet.text }: IconProps) {
  const line = { stroke: color, strokeWidth: 1.5, strokeMiterlimit: 10 };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle {...line} cx="15.59" cy="7.13" r="5.13" />
      <Circle {...line} cx="6.36" cy="16.36" r="3.08" />
      <Circle {...line} cx="16.62" cy="19.44" r="2.56" />
    </Svg>
  );
}

/** Галочка бейджа «Підтверджено» */
export function BadgeCheckIcon({ size = 12, color = cabinet.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <Path {...stroke(color)} d="M2.5 6.2 4.8 8.5 9.5 3.5" />
    </Svg>
  );
}
