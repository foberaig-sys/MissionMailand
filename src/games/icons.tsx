// Gezeichnete Symbole der Mini-Games, je 120 × 120. Licht kommt immer von links oben.
import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { GameId } from './logic';

type Stops = readonly (readonly [offset: number, color: string, opacity?: number])[];
const stops = (list: Stops) => list.map(([offset, color, opacity]) => <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity ?? 1} />);
/** Verlauf von oben nach unten, mit `x` von links nach rechts. */
export const Fade = ({ id, list, x }: { id: string; list: Stops; x?: boolean }) => (
  <LinearGradient id={id} x1="0" y1="0" x2={x ? '1' : '0'} y2={x ? '0' : '1'}>
    {stops(list)}
  </LinearGradient>
);
export const Glow = ({ id, list, cx = 0.5, cy = 0.5, r = 0.5 }: { id: string; list: Stops; cx?: number; cy?: number; r?: number }) => (
  <RadialGradient id={id} cx={cx} cy={cy} r={r} fx={cx} fy={cy}>
    {stops(list)}
  </RadialGradient>
);

export const HEART = 'M12 21.3C5.4 15.9 1.6 12.4 1.6 8.1 1.6 4.9 4 2.6 7 2.6c2.1 0 4 1.1 5 3 1-1.9 2.9-3 5-3 3 0 5.4 2.3 5.4 5.5 0 4.3-3.8 7.8-10.4 13.2z';
export const SPADE = 'M12 1.6C9.6 5.6 2.2 9 2.2 14.1c0 2.8 2 4.7 4.5 4.7 1.7 0 3.2-.8 4.1-2.2-.2 2.6-1.2 4.6-3 5.800h8.400c-1.8-1.2-2.8-3.2-3-5.8.9 1.4 2.4 2.2 4.1 2.2 2.5 0 4.5-1.9 4.5-4.700C21.8 9 14.4 5.6 12 1.600z';

const Shadow = ({ y = 111, rx = 34 }: { y?: number; rx?: number }) => <Ellipse cx={60} cy={y} rx={rx} ry={5} fill="#000000" opacity={0.28} />;

function BusIcon() {
  return (
    <>
      <Defs>
        <Fade id="bus-body" list={[[0, '#FF6A55'], [0.5, '#E03A2A'], [1, '#A51F15']]} />
        <Fade id="bus-cream" list={[[0, '#FFF9E8'], [1, '#EFDDB4']]} />
        <Fade id="bus-glass" list={[[0, '#2C4E63'], [1, '#0E2230']]} />
        <Glow id="bus-lamp" list={[[0, '#FFFFFF'], [0.5, '#FFF0AE'], [1, '#F2B632']]} cx={0.4} cy={0.35} r={0.7} />
        <Fade id="bus-chrome" list={[[0, '#F7F9FA'], [0.5, '#A9B3B9'], [1, '#6C777E']]} />
        <ClipPath id="bus-window">
          <Path d="M27 45q0-5 5-5h56q5 0 5 5v21q0 4-4 4H31q-4 0-4-4z" />
        </ClipPath>
      </Defs>
      <Shadow rx={46} />
      <Rect x={27} y={98} width={15} height={14} rx={4} fill="#15181B" />
      <Rect x={78} y={98} width={15} height={14} rx={4} fill="#15181B" />
      <Path d="M14 53q-6 0-6 5v11q0 3 3 3h5zM106 53q6 0 6 5v11q0 3-3 3h-5z" fill="#23282C" />
      <Path d="M20 30Q20 11 40 11h40q20 0 20 19v66q0 6-6 6H26q-6 0-6-6z" fill="url(#bus-body)" />
      <Path d="M20 34q0-23 20-23h40q20 0 20 23z" fill="url(#bus-cream)" />
      <Path d="M27 25q3-10 14-10h20" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.85} />
      <Rect x={35} y={19} width={50} height={15} rx={4} fill="#17130B" />
      {([[HEART, 40, '#FF5A4A'], [SPADE, 54, '#FFE9A8'], [HEART, 68, '#FF5A4A']] as const).map(([d, x, fill]) => (
        <Path key={x} d={d} fill={fill} transform={`translate(${x} 21) scale(0.48)`} />
      ))}
      <Path d="M27 45q0-5 5-5h56q5 0 5 5v21q0 4-4 4H31q-4 0-4-4z" fill="url(#bus-glass)" stroke="#5F1009" strokeWidth={1.5} />
      <G clipPath="url(#bus-window)">
        <Path d="M36 38h14L34 74H20zM56 38h6L46 74h-6z" fill="#FFFFFF" opacity={0.2} />
        <Path d="M43 71l14-13M77 71L63 58" stroke="#0A0E11" strokeWidth={2} strokeLinecap="round" />
      </G>
      <Line x1={60} y1={40} x2={60} y2={70} stroke="#5F1009" strokeWidth={2} />
      <Rect x={20} y={74} width={80} height={4} fill="#FFF3D3" opacity={0.95} />
      <Circle cx={33} cy={87} r={7.5} fill="url(#bus-chrome)" />
      <Circle cx={33} cy={87} r={5.6} fill="url(#bus-lamp)" />
      <Circle cx={87} cy={87} r={7.5} fill="url(#bus-chrome)" />
      <Circle cx={87} cy={87} r={5.6} fill="url(#bus-lamp)" />
      <Rect x={46} y={82} width={28} height={11} rx={3} fill="#5F1009" />
      {[84.5, 87.5, 90.5].map((y) => <Line key={y} x1={49} x2={71} y1={y} y2={y} stroke="#E8B9B2" strokeWidth={1.3} strokeLinecap="round" />)}
      <Rect x={15} y={97} width={90} height={7} rx={3.5} fill="url(#bus-chrome)" />
    </>
  );
}

function ImposterIcon() {
  return (
    <>
      <Defs>
        <Fade id="imp-coat" list={[[0, '#3B2C63'], [1, '#150D2B']]} />
        <Fade id="imp-hat" list={[[0, '#6C55A8'], [0.6, '#3A2B68'], [1, '#231844']]} />
        <Fade id="imp-face" list={[[0, '#05030C'], [1, '#1A1230']]} />
        <Glow id="imp-eye" list={[[0, '#FFFFFF'], [0.55, '#FFE27A'], [1, '#FFB300']]} />
        <Glow id="imp-halo" list={[[0, '#FFC93C', 0.55], [1, '#FFC93C', 0]]} />
      </Defs>
      <Path d="M12 114q1-27 25-33l23-6 23 6q24 6 25 33z" fill="url(#imp-coat)" />
      <Path d="M60 114L36 72l-9 14 15 28zM60 114l24-42 9 14-15 28z" fill="#5A4594" />
      <Path d="M60 114L36 72l-4 6zM60 114l24-42 4 6z" fill="#8B75C9" opacity={0.7} />
      <Path d="M50 96h20l-6 18h-8z" fill="#D7263D" />
      <Path d="M52 92h16l-3 8H55z" fill="#F04A5D" />
      <Path d="M36 46h48v22q0 25-24 25T36 68z" fill="url(#imp-face)" />
      <Circle cx={49} cy={62} r={13} fill="url(#imp-halo)" />
      <Circle cx={71} cy={62} r={13} fill="url(#imp-halo)" />
      <Path d="M41 58q9 0 14 7-8 4-12 0-2-3-2-7zM79 58q-9 0-14 7 8 4 12 0 2-3 2-7z" fill="url(#imp-eye)" />
      <Path d="M52 79q8 5 17-2" stroke="#8B75C9" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M33 45q2-32 14-35 6-1 13 4 7-5 13-4 12 3 14 35z" fill="url(#imp-hat)" />
      <Path d="M33 45q1-7 1.5-10 25 7 51 0 1 4 1.5 10z" fill="#D7263D" />
      <Path d="M10 46q3-7 23-5 27 6 54 0 20-2 23 5 1 8-23 11-27 3-54 0Q9 54 10 46z" fill="url(#imp-hat)" />
      <Path d="M14 45q6-4 20-1 26 5 52 0 14-3 20 1" stroke="#A892E4" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
      <Path d="M43 27q2-11 7-12" stroke="#B9A7EC" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.7} />
    </>
  );
}

function ForeheadIcon() {
  return (
    <>
      <Defs>
        <Glow id="fh-skin" list={[[0, '#FFE1BC'], [0.6, '#F8BE85'], [1, '#DE8C4E']]} cx={0.36} cy={0.32} r={0.8} />
        <Fade id="fh-hair" list={[[0, '#7A3F1C'], [1, '#43200C']]} />
        <Fade id="fh-note" list={[[0, '#FFF3A0'], [1, '#FFD534']]} />
      </Defs>
      <Shadow />
      <Path d="M16 62q-6-49 44-51 50 2 44 51l-6 12H22z" fill="url(#fh-hair)" />
      <Circle cx={19} cy={70} r={9} fill="#EFA568" />
      <Circle cx={101} cy={70} r={9} fill="#EFA568" />
      <Path d="M21 52q0-22 39-22t39 22v18q0 38-39 38T21 70z" fill="url(#fh-skin)" />
      <Path d="M21 56q-4-29 24-34 24-6 42 8 14 9 12 28-7-6-10-15-33 5-52-3-12 4-16 16z" fill="url(#fh-hair)" />
      <Ellipse cx={34} cy={86} rx={8} ry={5} fill="#F0744F" opacity={0.45} />
      <Ellipse cx={86} cy={86} rx={8} ry={5} fill="#F0744F" opacity={0.45} />
      <Path d="M36 76q6-8 13 0M71 76q7-8 13 0" stroke="#3A1B09" strokeWidth={3.6} strokeLinecap="round" fill="none" />
      <Path d="M43 87q17 4 34 0-2 16-17 16T43 87z" fill="#6B1C14" />
      <Path d="M45 88q15 3 30 0l-1 4q-14 3-28 0z" fill="#FFFFFF" />
      <Path d="M52 100q8-6 16 0-8 5-16 0z" fill="#F2707A" />
      <G transform="rotate(-6 60 42)">
        <Path d="M38 26h46v32q-20 0-40 4-5-2-6-6z" fill="#7A3A00" opacity={0.28} />
        <Path d="M36 23h48v32q-20-1-41 4-6-2-7-7z" fill="url(#fh-note)" />
        <Path d="M36 52q3 5 7 7 0-5 2-6z" fill="#D9A400" />
        <Rect x={36} y={23} width={48} height={7} fill="#F5C518" opacity={0.6} />
        <Path d="M53 37q1-6 8-6 7 1 6 7-1 4-6 6v3" stroke="#1F2A44" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Circle cx={61} cy={52.5} r={2.6} fill="#1F2A44" />
      </G>
    </>
  );
}

export const FUSE = 'M76 30c4-12 13-15 20-10';
/** Die Bombe ohne Funken, denn im Spiel sprühen die Funken wirklich. */
export function BombBody() {
  return (
    <>
      <Defs>
        <Glow id="bomb-ball" list={[[0, '#6C7480'], [0.28, '#343A44'], [0.7, '#14171C'], [1, '#05070A']]} cx={0.34} cy={0.28} r={0.8} />
        <Fade id="bomb-cap" x list={[[0, '#C9D0D8'], [0.35, '#7C8590'], [1, '#2B3038']]} />
        <Glow id="bomb-rim" list={[[0.8, '#FF8A2B', 0], [1, '#FF8A2B', 0.55]]} cx={0.42} cy={0.6} r={0.62} />
      </Defs>
      <Path d={FUSE} stroke="#6B4A25" strokeWidth={6} strokeLinecap="round" fill="none" />
      <Path d={FUSE} stroke="#E2BE85" strokeWidth={4} strokeLinecap="round" strokeDasharray="3 2.6" fill="none" />
      <G transform="rotate(28 55 70)">
        <Rect x={43} y={21} width={24} height={15} rx={3.5} fill="url(#bomb-cap)" />
        <Rect x={40} y={31} width={30} height={7} rx={3.5} fill="url(#bomb-cap)" />
      </G>
      <Circle cx={55} cy={70} r={39} fill="url(#bomb-ball)" />
      <Circle cx={55} cy={70} r={39} fill="url(#bomb-rim)" />
      <Path d="M25 63q4-20 21-26" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.75} />
      <Circle cx={24} cy={74} r={3} fill="#FFFFFF" opacity={0.6} />
    </>
  );
}

const STAR = 'M0-15L3.4-5 13-9 6.5-1 15 4 5 5.5 6 15 0 7-6 15-5 5.5-15 4-6.5-1-13-9-3.4-5z';
export function Spark() {
  return (
    <>
      <Defs>
        <Glow id="spark-halo" list={[[0, '#FFF6C9'], [0.3, '#FFC23C', 0.85], [1, '#FF7A00', 0]]} />
      </Defs>
      <Circle r={22} fill="url(#spark-halo)" />
      <Path d={STAR} fill="#FF9500" />
      <Path d={STAR} fill="#FFE45C" transform="scale(0.68)" />
      <Circle r={3.6} fill="#FFFFFF" />
    </>
  );
}

function BombIcon() {
  return (
    <>
      <Shadow />
      <BombBody />
      <G transform="translate(97 20)">
        <Spark />
      </G>
    </>
  );
}

/** Kreisbogen für Skalen: Winkel 0 zeigt nach links, 180 nach rechts. */
export function wedge(cx: number, cy: number, inner: number, outer: number, from: number, to: number) {
  const at = (r: number, deg: number) => {
    const a = Math.PI * (1 + deg / 180);
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  };
  const large = to - from > 180 ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}z`;
}

function ScaleIcon() {
  return (
    <>
      <Defs>
        <Fade id="sc-brass" list={[[0, '#FFF0B8'], [0.35, '#E0B04A'], [0.7, '#A87420'], [1, '#6E4710']]} />
        <Glow id="sc-face" list={[[0, '#FFFFFF'], [0.7, '#F6F0E0'], [1, '#D8CDB2']]} cx={0.45} cy={0.35} r={0.75} />
        <Glow id="sc-hub" list={[[0, '#7A8088'], [1, '#14171A']]} cx={0.35} cy={0.3} r={0.8} />
      </Defs>
      <Shadow rx={38} />
      <Circle cx={60} cy={59} r={50} fill="url(#sc-brass)" />
      <Circle cx={60} cy={59} r={43} fill="#5B3A0C" />
      <Circle cx={60} cy={59} r={41} fill="url(#sc-face)" />
      {['#2C9E9A', '#6CC04A', '#FFC928', '#F58A1F', '#DD3B2A'].map((color, i) => (
        <Path key={color} d={wedge(60, 65, 23, 34, -14 + i * 41.6 + 1, -14 + (i + 1) * 41.6 - 1)} fill={color} />
      ))}
      <Path d="M57 68L84 40 63 70z" fill="#C4261D" />
      <Path d="M57 68L84 40 60 69z" fill="#FF5B4C" />
      <Circle cx={60} cy={67} r={7.5} fill="url(#sc-hub)" />
      <Circle cx={58} cy={65} r={2} fill="#FFFFFF" opacity={0.7} />
      <Rect x={47} y={82} width={26} height={8} rx={4} fill="#2A2115" />
      <Rect x={49.5} y={84.5} width={21} height={3} rx={1.5} fill="#FFC928" />
      <Path d="M26 45q8-20 29-23" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.75} />
    </>
  );
}

function BluffIcon() {
  return (
    <>
      <Defs>
        <Glow id="bl-gold" list={[[0, '#FFF6CF'], [0.45, '#F6C94F'], [1, '#A8690F']]} cx={0.35} cy={0.25} r={0.95} />
        <Glow id="bl-back" list={[[0, '#7D5CFF'], [0.6, '#4A2AB8'], [1, '#251066']]} cx={0.35} cy={0.25} r={0.95} />
        <Fade id="bl-ribbon" list={[[0, '#FF5D7E'], [1, '#B3123D']]} />
      </Defs>
      <Path d="M100 30q14 22 4 40-6 10 2 22l-9-3-5 8q-8-15-1-29 6-14-1-32z" fill="url(#bl-ribbon)" />
      <G transform="rotate(14 82 48)">
        <Path d="M54 22q28 9 56 0 3 57-28 70-31-13-28-70z" fill="url(#bl-back)" />
        <Path d="M64 45q6-5 12 0-6 7-12 0zM88 45q6-5 12 0-6 7-12 0z" fill="#12062F" />
        <Path d="M68 76q14-15 28 0-14-7-28 0z" fill="#12062F" />
        <Path d="M96 52q5 6 0 9-5-3 0-9z" fill="#8FE3FF" />
      </G>
      <G transform="rotate(-10 42 58)">
        <Path d="M10 28q32 11 64 0 5 64-32 82Q5 92 10 28z" fill="#1B0610" opacity={0.35} transform="translate(4 3)" />
        <Path d="M10 26q32 11 64 0 5 64-32 82Q5 90 10 26z" fill="url(#bl-gold)" />
        <Path d="M20 53q8-10 17-1-9 9-17 1zM47 52q9-9 17 1-8 8-17-1z" fill="#3A1502" />
        <Path d="M19 43q8-6 17-2M48 41q9-4 17 2" stroke="#8A4F06" strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path d="M20 72q22 9 44 0-4 25-22 25T20 72z" fill="#3A1502" />
        <Path d="M22 74q20 8 40 0l-1.5 5q-18 6-37 0z" fill="#FFFFFF" />
        <Path d="M42 54l-4 13q4 3 8 0z" fill="#C98612" />
        <Path d="M15 34q12 5 24 5" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" fill="none" opacity={0.8} />
      </G>
    </>
  );
}

function FingerIcon() {
  return (
    <>
      <Defs>
        <Fade id="fg-skin" x list={[[0, '#FFD9B0'], [0.5, '#F7BA82'], [1, '#CF7F46']]} />
        <Fade id="fg-nail" list={[[0, '#FFF1EA'], [1, '#F4B9A4']]} />
        <Fade id="fg-cuff" list={[[0, '#FFFFFF'], [1, '#B9CBEA']]} />
        <Glow id="fg-glow" list={[[0, '#FFFFFF'], [0.4, '#7CF3FF', 0.8], [1, '#23C4FF', 0]]} />
      </Defs>
      <Circle cx={56} cy={37} r={36} fill="url(#fg-glow)" />
      <Circle cx={56} cy={37} r={31} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.45} />
      <Circle cx={56} cy={37} r={23} fill="none" stroke="#FFFFFF" strokeWidth={3.5} strokeDasharray="28 8" strokeLinecap="round" />
      <Path d="M46 38q0-10 10-10t10 10v27q3-7 10-5 5 2 5 7 3-5 9-3 5 2 5 8 3-3 7-1 5 3 3 11l-5 20q-2 9-12 9H63q-7 0-11-6L36 82q-4-7 2-10 5-2 8 3z" fill="url(#fg-skin)" />
      <Path d="M66 65v14M81 68v12M95 73v9" stroke="#B4652F" strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
      <Path d="M50.5 40q0-8 5.5-8t5.5 8q0 5-5.5 5t-5.5-5z" fill="url(#fg-nail)" />
      <Path d="M50 52v20" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
      <Path d="M54 105h47q3 0 3 3v9H51v-9q0-3 3-3z" fill="url(#fg-cuff)" />
    </>
  );
}

const ICONS: Record<GameId, () => ReactNode> = { bus: BusIcon, imposter: ImposterIcon, forehead: ForeheadIcon, bomb: BombIcon, scale: ScaleIcon, bluff: BluffIcon, finger: FingerIcon };

export function GameIcon({ id, size }: { id: GameId; size: number }) {
  const Icon = ICONS[id];
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Icon />
    </Svg>
  );
}
