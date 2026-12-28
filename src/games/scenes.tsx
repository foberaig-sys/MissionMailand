// Hintergründe der Mini-Games. Alles ist gezeichnet und füllt den ganzen Bildschirm.
import { memo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import { Fade, Glow } from './icons';
import type { GameId } from './logic';

const W = 390;
const H = 844;
const Full = ({ fill, opacity }: { fill: string; opacity?: number }) => <Rect x={-60} y={-20} width={W + 120} height={H + 40} fill={fill} opacity={opacity} />;
const Vignette = ({ id, strength = 0.6 }: { id: string; strength?: number }) => (
  <>
    <Defs>
      <Glow id={id} r={0.75} cy={0.45} list={[[0.35, '#000000', 0], [1, '#000000', strength]]} />
    </Defs>
    <Full fill={`url(#${id})`} />
  </>
);

/** Holz mit Maserung. */
function Wood({ id, y, height, tone }: { id: string; y: number; height: number; tone: readonly [string, string, string] }) {
  return (
    <G>
      <Defs>
        <Fade id={id} list={[[0, tone[0]], [0.12, tone[1]], [1, tone[2]]]} />
      </Defs>
      <Rect x={-60} y={y} width={W + 120} height={height} fill={`url(#${id})`} />
      {Array.from({ length: Math.ceil(height / 11) }, (_, i) => {
        const at = y + 8 + i * 11;
        const wave = 3 + ((i * 7) % 5);
        return <Path key={i} d={`M-60 ${at}q90 ${-wave} 170 ${wave * 0.6}t180 ${-wave * 0.4}t190 ${wave * 0.5}`} stroke="#000000" strokeOpacity={0.1 + ((i * 3) % 4) * 0.035} strokeWidth={1 + (i % 3) * 0.6} fill="none" />;
      })}
      <Rect x={-60} y={y} width={W + 120} height={2} fill="#FFFFFF" opacity={0.28} />
    </G>
  );
}

/** Kartentisch: Filz mit Goldlinie und Holzrand am Fuß. */
function Felt() {
  return (
    <>
      <Defs>
        <Glow id="felt" r={0.72} cy={0.42} list={[[0, '#2F9C60'], [0.55, '#16693D'], [1, '#08351D']]} />
        <Pattern id="felt-weave" width={4} height={4} patternUnits="userSpaceOnUse">
          <Path d="M0 4L4 0M-1 1L1-1M3 5L5 3" stroke="#000000" strokeOpacity={0.13} strokeWidth={0.8} />
          <Circle cx={1} cy={1} r={0.4} fill="#FFFFFF" fillOpacity={0.12} />
        </Pattern>
        <Fade id="rail-shade" list={[[0, '#000000', 0], [1, '#000000', 0.5]]} />
      </Defs>
      <Full fill="url(#felt)" />
      <Full fill="url(#felt-weave)" />
      <Path d="M-40 640Q195 760 430 640" stroke="#E9C46A" strokeOpacity={0.55} strokeWidth={2.4} fill="none" />
      <Path d="M-40 650Q195 770 430 650" stroke="#E9C46A" strokeOpacity={0.3} strokeWidth={1.2} fill="none" />
      <Rect x={-60} y={662} width={W + 120} height={26} fill="url(#rail-shade)" />
      <Wood id="rail" y={686} height={180} tone={['#A86A38', '#6F3F1C', '#2E1608']} />
    </>
  );
}

/** Verhörzimmer: Licht durch die Jalousie, Tisch im Vordergrund. */
function Office() {
  return (
    <>
      <Defs>
        <Fade id="office" list={[[0, '#2C2050'], [0.6, '#1A1236'], [1, '#0B0719']]} />
        <Glow id="lamp" r={0.6} cy={0.02} list={[[0, '#FFDF9E', 0.6], [0.5, '#B98BFF', 0.18], [1, '#B98BFF', 0]]} />
      </Defs>
      <Full fill="url(#office)" />
      <G transform="rotate(-14 195 300)">
        {Array.from({ length: 13 }, (_, i) => <Rect key={i} x={-120} y={70 + i * 34} width={640} height={15} fill="#C7A8FF" opacity={0.085 - Math.abs(i - 6) * 0.008} />)}
      </G>
      <Full fill="url(#lamp)" />
      <Wood id="desk" y={668} height={200} tone={['#6B4632', '#3B2418', '#140A06']} />
      <Vignette id="office-v" strength={0.55} />
    </>
  );
}

/** Pinnwand aus Kork. */
function Cork() {
  return (
    <>
      <Defs>
        <Glow id="cork" r={0.8} cy={0.35} list={[[0, '#E9A865'], [0.6, '#C97F3C'], [1, '#8A4B1A']]} />
        <Pattern id="cork-grain" width={46} height={46} patternUnits="userSpaceOnUse">
          {[[4, 6, 1.8], [15, 13, 1], [27, 5, 2.2], [38, 16, 1.4], [9, 25, 2.4], [22, 30, 1.2], [35, 34, 2], [44, 27, 1], [14, 41, 1.6], [29, 43, 1], [41, 3, 1.1], [3, 37, 1.1]].map(([x, y, r], i) => (
            <Ellipse key={i} cx={x} cy={y} rx={r * 1.5} ry={r} fill={i % 3 ? '#6E3A10' : '#FFD9A3'} fillOpacity={i % 3 ? 0.3 : 0.34} />
          ))}
        </Pattern>
      </Defs>
      <Full fill="url(#cork)" />
      <Full fill="url(#cork-grain)" />
      <Vignette id="cork-v" strength={0.5} />
    </>
  );
}

/** Kellergewölbe aus Ziegeln, von der Lunte warm beleuchtet. */
function Cellar() {
  return (
    <>
      <Defs>
        <Fade id="cellar" list={[[0, '#3A1511'], [1, '#1B0806']]} />
        <Pattern id="bricks" width={84} height={52} patternUnits="userSpaceOnUse">
          <Rect width={84} height={52} fill="#140504" />
          {[[2, 2, 80], [-40, 28, 80], [44, 28, 80]].map(([x, y, w], i) => (
            <G key={i}>
              <Rect x={x} y={y} width={w} height={22} rx={2.5} fill={['#6A2A20', '#5A221A', '#73301F'][i]} />
              <Rect x={x + 2} y={y + 1} width={w - 4} height={2} rx={1} fill="#FFB08A" opacity={0.22} />
            </G>
          ))}
        </Pattern>
        <Glow id="embers" r={0.62} cy={0.5} list={[[0, '#FF8A2B', 0.62], [0.5, '#E0381A', 0.24], [1, '#E0381A', 0]]} />
      </Defs>
      <Full fill="url(#cellar)" />
      <Full fill="url(#bricks)" opacity={0.75} />
      <Full fill="url(#embers)" />
      <Vignette id="cellar-v" strength={0.88} />
    </>
  );
}


/** Gerätetafel aus gebürstetem Metall. */
function Metal() {
  return (
    <>
      <Defs>
        <Fade id="metal" list={[[0, '#2F6771'], [0.45, '#174751'], [1, '#081F26']]} />
        <Pattern id="brushed" width={120} height={7} patternUnits="userSpaceOnUse">
          <Line x1={0} x2={120} y1={1} y2={1} stroke="#FFFFFF" strokeOpacity={0.05} />
          <Line x1={0} x2={70} y1={3} y2={3} stroke="#000000" strokeOpacity={0.12} />
          <Line x1={30} x2={120} y1={5} y2={5} stroke="#FFFFFF" strokeOpacity={0.035} />
        </Pattern>
        <Glow id="sheen" cx={0.3} cy={0.12} r={0.7} list={[[0, '#C9F6FF', 0.28], [1, '#C9F6FF', 0]]} />
      </Defs>
      <Full fill="url(#metal)" />
      <Full fill="url(#brushed)" />
      <Full fill="url(#sheen)" />
      <Vignette id="metal-v" strength={0.5} />
    </>
  );
}

/** Theater: Samtvorhang, Scheinwerfer und Bühnenboden. */
function Theatre() {
  const fold = W / 9;
  return (
    <>
      <Defs>
        <Fade id="velvet" x list={[[0, '#3E0620'], [0.3, '#A91C58'], [0.48, '#D93A78'], [0.7, '#8D1246'], [1, '#3E0620']]} />
        <Fade id="velvet-shade" list={[[0, '#000000', 0.45], [0.25, '#000000', 0.05], [1, '#000000', 0.5]]} />
        <Glow id="spot" r={0.62} cy={0.36} list={[[0, '#FFF1D0', 0.42], [0.6, '#FFD6A0', 0.1], [1, '#FFD6A0', 0]]} />
        <Fade id="trim" list={[[0, '#FFE9A8'], [1, '#B9791D']]} />
      </Defs>
      {Array.from({ length: 13 }, (_, i) => <Rect key={i} x={(i - 2) * fold} y={-20} width={fold + 0.6} height={740} fill="url(#velvet)" />)}
      <Rect x={-60} y={-20} width={W + 120} height={740} fill="url(#velvet-shade)" />
      <Rect x={-60} y={694} width={W + 120} height={9} fill="url(#trim)" />
      {Array.from({ length: 64 }, (_, i) => <Rect key={i} x={-60 + i * 8} y={703} width={5} height={13} rx={2} fill="#D9A33C" />)}
      <Wood id="boards" y={714} height={150} tone={['#C98B4C', '#8A5426', '#3C1E0A']} />
      <Full fill="url(#spot)" />
      <Vignette id="theatre-v" strength={0.62} />
    </>
  );
}

/** Glasfläche mit Leuchtringen. */
function Glass() {
  return (
    <>
      <Defs>
        <Glow id="glass" r={0.8} cy={0.45} list={[[0, '#1F86FF'], [0.5, '#0C3FA8'], [1, '#040F38']]} />
        <Pattern id="dots" width={26} height={26} patternUnits="userSpaceOnUse">
          <Circle cx={13} cy={13} r={1.1} fill="#BFE6FF" fillOpacity={0.3} />
        </Pattern>
      </Defs>
      <Full fill="url(#glass)" />
      <Full fill="url(#dots)" />
      {[80, 140, 210, 290, 380].map((r, i) => <Circle key={r} cx={195} cy={400} r={r} fill="none" stroke="#9FDCFF" strokeOpacity={0.3 - i * 0.05} strokeWidth={1.5} />)}
      <Path d="M-60-20h260L-60 480z" fill="#FFFFFF" opacity={0.05} />
      <Vignette id="glass-v" strength={0.45} />
    </>
  );
}

const SCENES: Record<GameId, () => ReactNode> = { bus: Felt, imposter: Office, forehead: Cork, bomb: Cellar, scale: Metal, bluff: Theatre, finger: Glass };

export const Scene = memo(function Scene({ id }: { id: GameId }) {
  const Art = SCENES[id];
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
      <Art />
    </Svg>
  );
});
