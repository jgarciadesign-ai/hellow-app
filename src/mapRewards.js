import { distanceMeters, NEARBY_RADIUS_METERS, PRECISE_ACCURACY_METERS } from './liveMap.js';

export const REWARD_REACH_FEET = 25;
const FEET_PER_METER = 3.28084;
const REWARD_FIX_MAX_AGE = 55000;

export function rewardReach(target, fix, now = Date.now(), reachFeet = REWARD_REACH_FEET) {
  if (!target || !fix || !Number.isFinite(fix.timestamp) || now - fix.timestamp >= REWARD_FIX_MAX_AGE) return 'waiting';
  const { accuracy } = fix.coords;
  if (fix.approximate || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > PRECISE_ACCURACY_METERS) return 'accuracy';

  // Give GPS drift a small allowance without treating its whole uncertainty circle as in range.
  const tolerance = Math.min(4, accuracy * 0.35);
  return distanceMeters(fix.coords, target) <= reachFeet / FEET_PER_METER + (reachFeet === REWARD_REACH_FEET ? tolerance : 0) ? 'ready' : 'distance';
}

const pointRewards = [
  { pointsValue: 5, emoji: '✨', subtitle: 'A small bonus for exploring nearby.' },
  { pointsValue: 10, emoji: '⚡', subtitle: 'Bonus points for exploring nearby.' }
];

export function generatePointsDrops(seed = 1, random = Math.random) {
  const offset = random() * Math.PI * 2;
  return [[8, 17], [60, 125], [175, 260], [310, 440], [495, 650], [685, Math.floor(NEARBY_RADIUS_METERS * FEET_PER_METER * 0.97)]].map(([min, max], index, sectors) => {
    const angle = offset + (index + random() * 0.55) * Math.PI * 2 / sectors.length;
    const distanceFt = Math.round(min + random() * (max - min));
    const reward = pointRewards[random() < 0.75 ? 0 : 1];
    return {
      id: `points-${seed}-${index}`,
      distanceFt,
      distanceLabel: `${distanceFt} ft away`,
      mapCoord: { x: 50 + Math.cos(angle), y: 47 + Math.sin(angle) },
      claimed: false,
      reward: { ...reward, partner: 'HELLOW Points Drop', title: `+${reward.pointsValue} Bonus Points`, badge: `${reward.pointsValue} PTS DROP` }
    };
  });
}
