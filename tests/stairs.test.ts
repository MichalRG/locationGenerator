import { describe, expect, it } from 'vitest';
import { Prop } from '../src/app/location';
import { stairFlights } from '../src/app/stairs';

function stair(id: string, x: number, y: number, rotation = 0): Prop {
  return { id, kind: 'wooden-stairs', x, y, rotation };
}

describe('joined stairs', () => {
  it('forms a continuous flight across touching sides and a small gap between ends', () => {
    const stairs = [
      stair('first', 2.5, 2.5),
      { ...stair('side', 3.5, 2.5), kind: 'stone-stairs' as const },
      stair('end', 2.5, 4.5),
      stair('reverse', 3.5, 4.5, 180),
      stair('distant', 7.5, 2.5),
    ];
    const joined = stairFlights(stairs);
    expect(joined.get('first')).toBe(joined.get('side'));
    expect(joined.get('first')).toBe(joined.get('end'));
    expect(joined.get('first')?.deck.some(({ kind }) => kind === 'stone-stairs')).toBe(true);
    expect(joined.has('reverse')).toBe(false);
    expect(joined.has('distant')).toBe(false);
  });

  it('uses the direction of angled stairs and separates a turned or deleted piece', () => {
    const offset = Math.SQRT1_2;
    const first = stair('first', 4, 4, 45);
    const second = stair('second', 4 + offset, 4 + offset, 45);
    const joined = stairFlights([first, second]);
    expect(joined.get('first')?.ids).toEqual(['first', 'second']);
    expect(stairFlights([first, { ...second, rotation: 40 }]).size).toBe(0);
    expect(stairFlights([second]).size).toBe(0);
    expect(stairFlights([stair('a', 2, 2), stair('b', 2, 3)]).size).toBe(2);
  });
});
