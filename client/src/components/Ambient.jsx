import { memo } from 'react';
import { Icon } from './ui/Icon.jsx';

// Fixed positions and timings so the scene is the same on every render (no Math.random).
const LEAVES = [
  { left: '6%', dur: 26, delay: -3, size: 18, drift: '10vw', spin: '280deg', alpha: 0.38 },
  { left: '18%', dur: 32, delay: -17, size: 14, drift: '-8vw', spin: '-240deg', alpha: 0.27 },
  { left: '31%', dur: 24, delay: -9, size: 22, drift: '14vw', spin: '320deg', alpha: 0.3 },
  { left: '47%', dur: 36, delay: -26, size: 16, drift: '-12vw', spin: '-300deg', alpha: 0.25 },
  { left: '58%', dur: 28, delay: -5, size: 20, drift: '9vw', spin: '260deg', alpha: 0.34 },
  { left: '72%', dur: 30, delay: -21, size: 15, drift: '-10vw', spin: '-280deg', alpha: 0.28 },
  { left: '86%', dur: 25, delay: -12, size: 19, drift: '7vw', spin: '300deg', alpha: 0.34 },
  { left: '39%', dur: 40, delay: -33, size: 13, drift: '11vw', spin: '220deg', alpha: 0.23 },
  { left: '93%', dur: 34, delay: -2, size: 17, drift: '-14vw', spin: '-260deg', alpha: 0.27 },
  { left: '64%', dur: 38, delay: -29, size: 12, drift: '6vw', spin: '240deg', alpha: 0.23 },
];

/** Decorative background: slow drifting light and a few falling leaves. Hidden from assistive tech. */
function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      {LEAVES.map((l, i) => (
        <span
          key={i}
          className="leaf"
          style={{
            left: l.left,
            width: l.size,
            height: l.size,
            '--dur': `${l.dur}s`,
            '--delay': `${l.delay}s`,
            '--drift': l.drift,
            '--spin': l.spin,
            '--alpha': l.alpha,
          }}
        >
          <Icon name="leaf" className="block size-full" />
        </span>
      ))}
    </div>
  );
}

export default memo(Ambient);
