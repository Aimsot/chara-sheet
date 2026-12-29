import { STYLE_DATA, STYLE_MAGIC_TYPE, StyleKey } from '@/constants/preciousdays';
import { Character } from '@/types/preciousdays/character';

const EQUIP_SLOTS = ['rHand', 'lHand', 'head', 'body', 'accessory', 'guardian'] as const;

/**
 * HP/MP の基本値（スタイル基本値 + 成長率 × (GL + マイルストーン成長回数)）
 * マイルストーン：各GLのサイクル内で累計3000exp到達ごとに +1
 */
export function calcHpMpBase(style: string, gl: number, experience: number) {
  const styleData = STYLE_DATA[style as StyleKey];
  const glLevel = gl || 0;
  const completedCycles = Math.max(0, glLevel - 1);
  const currentCycleExp = Math.max(0, (experience || 0) - completedCycles * 10000);
  const hpMpMilestoneCount = completedCycles + (currentCycleExp >= 3000 ? 1 : 0);
  const growthCount = glLevel + hpMpMilestoneCount;

  return {
    hpBase: (styleData?.hp.base || 0) + (styleData?.hp.growth || 0) * growthCount,
    mpBase: (styleData?.mp.base || 0) + (styleData?.mp.growth || 0) * growthCount,
  };
}

/** WP の基本値（情熱 + 優愛） */
export function calcWpBase(abilities: Character['abilities']) {
  return (abilities?.passion?.total || 0) + (abilities?.affection?.total || 0);
}

/**
 * 戦闘値・特殊判定のベース値と装備修正
 * 魔術値・ダメージの装備修正は付与術式のときだけ加算する
 */
export function calcCombatStats(
  abilities: Character['abilities'],
  equipment: Character['equipment'] | undefined,
  style: string
) {
  const p = abilities?.physical?.total || 0;
  const i = abilities?.intellect?.total || 0;
  const m = abilities?.mystic?.total || 0;
  const a = abilities?.agility?.total || 0;
  const pa = abilities?.passion?.total || 0;
  const af = abilities?.affection?.total || 0;

  const magicType = STYLE_MAGIC_TYPE[style] || '付与術式';

  let magicBase = 0;
  if (magicType === '付与術式') magicBase = p + a;
  else if (magicType === '詠唱術式') magicBase = i + pa;
  else if (magicType === '神性術式') magicBase = m + af;

  const equip = { magic: 0, dodge: 0, defense: 0, damage: 0 };
  EQUIP_SLOTS.forEach((slot) => {
    const item = equipment?.[slot];
    if (!item) return;
    equip.dodge += Number(item.dodgeMod) || 0;
    equip.defense += Number(item.defenseMod) || 0;
    if (magicType === '付与術式') {
      equip.magic += Number(item.hitMod) || 0;
      equip.damage += Number(item.damage) || 0;
    }
  });

  return {
    magicType,
    base: {
      magic: magicBase,
      dodge: m + a + 7,
      defense: p,
      damage: 0,
      lore: i,
    },
    equip,
  };
}
