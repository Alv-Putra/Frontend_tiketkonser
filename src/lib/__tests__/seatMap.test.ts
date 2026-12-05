import { sectionAt, rotatePoint, nextSeatLabel, SECTION_SHAPES, createSeat, duplicateSection, rotateSection, insideShape, fillSectionSeats, labelFlip,
  COLOR_SWATCHES,
  DEFAULT_MAP_SIZE,
  SHAPE_PRESETS,
  createShape,
  curvePath,
  curveThickness,
  duplicateShape,
  readableText,
  seatFill,
  SEAT_SIZE,
  applyStatusDelta,
  clampRect,
  createSection,
  fitSectionToSeats,
  generateSeatBlock,
  intersects,
  moveSection,
  rowLabel,
  tempKey,
  toDraft,
  toPayload,
  uniqueLabel,
  visible,
  type DraftSection,
} from '../seatMap';
import type { SeatMap } from '@/types/dashboard';

const map: SeatMap = {
  id: '1',
  width: 800,
  height: 600,
  version: 2,
  sections: [{ id: '10', label: 'VIP', ticket_type_id: '7', x: 0, y: 0, width: 300, height: 200, sort_order: 0 }],
  seats: [
    { id: '100', section_id: '10', ticket_type_id: '7', label: 'A1', row_label: 'A', seat_number: 1, x: 16, y: 36, width: 28, height: 28, status: 'sold' },
    { id: '101', section_id: null, ticket_type_id: null, label: 'X', row_label: null, seat_number: null, x: 500, y: 500, width: 28, height: 28, status: 'blocked' },
  ],
};

describe('seatMap', () => {
  it('membuat label baris dan label unik', () => {
    expect([rowLabel(0), rowLabel(25), rowLabel(26), rowLabel(27), rowLabel(701), rowLabel(702)]).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
    expect(uniqueLabel(['Area 1', 'Area 2'], 'Area')).toBe('Area 3');
    expect(tempKey()).not.toBe(tempKey());
  });

  it('mengubah denah server menjadi draf dan kembali menjadi payload', () => {
    expect(toDraft(null)).toEqual({ ...DEFAULT_MAP_SIZE, sections: [], seats: [], shapes: [] });
    const draft = toDraft(map);
    expect(draft.sections[0]).toMatchObject({ key: '10', ticket_type_id: '7' });
    expect(draft.seats.map((seat) => [seat.key, seat.sectionKey, seat.status])).toEqual([['100', '10', 'available'], ['101', null, 'blocked']]);

    expect(toPayload(draft)).toEqual({
      width: 800,
      height: 600,
      sections: [{ label: 'VIP', ticket_type_id: '7', x: 0, y: 0, width: 300, height: 200, shape: 'rect', rotation: 0, sort_order: 0 }],
      seats: [
        { label: 'A1', section_label: 'VIP', ticket_type_id: '7', row_label: 'A', seat_number: 1, x: 16, y: 36, width: 28, height: 28, status: 'available' },
        { label: 'X', x: 500, y: 500, width: 28, height: 28, status: 'blocked' },
      ],
      shapes: [],
    });
    expect(toDraft({ ...map, sections: [{ ...map.sections[0], ticket_type_id: null }] }).sections[0].ticket_type_id).toBeNull();
  });

  it('membuat area baru yang tetap di dalam kanvas', () => {
    const draft = toDraft(map);
    const section = createSection(draft, { x: 790, y: -20 });
    expect(section).toMatchObject({ label: 'Area 1', x: 440, y: 0, width: 360, height: 220, ticket_type_id: null });
    expect(clampRect({ x: 5, y: 5, width: 900, height: 10 }, { width: 800, height: 600 })).toMatchObject({ x: 0, y: 5 });
  });

  it('menyusun blok kursi dan melanjutkan baris yang sudah ada', () => {
    const section: DraftSection = { key: 's', label: 'Tribun', ticket_type_id: '3', x: 100, y: 50, width: 200, height: 100, shape: 'rect', rotation: 0 };
    const first = generateSeatBlock(section, [], 2, 3);
    expect(first).toHaveLength(6);
    expect(first[0].width).toBe(SEAT_SIZE);
    expect(first[0]).toMatchObject({ label: 'A1', row_label: 'A', seat_number: 1, x: 116, y: 86, ticket_type_id: '3', sectionKey: 's' });
    expect(first[5]).toMatchObject({ label: 'B3', x: 116 + 2 * 36, y: 86 + 36 });

    const next = generateSeatBlock(section, first, 1, 2);
    expect(next.map((seat) => seat.label)).toEqual(['C1', 'C2']);
    expect(next[0].y).toBe(86 + 36 + 28 + 8);

    const fitted = fitSectionToSeats({ ...section, width: 50 }, [...first, ...next]);
    expect(fitted.width).toBe(116 + 72 + 28 - 100 + 16);
    expect(fitSectionToSeats({ ...section, width: 500, height: 500 }, first)).toMatchObject({ width: 500, height: 500 });
    expect(fitted.height).toBe(next[0].y + 28 - 50 + 16);
    expect(fitSectionToSeats(section, [])).toBe(section);
  });

  it('memindahkan area beserta kursinya dalam batas kanvas', () => {
    const base = toDraft(map);
    const other = { ...base.sections[0], key: '11', label: 'Festival' };
    const draft = { ...base, sections: [...base.sections, other] };
    const moved = moveSection(draft, '10', 900, 50);
    expect(moved.sections[1]).toBe(other);
    expect(moved.sections[0]).toMatchObject({ x: 500, y: 50 });
    expect(moved.seats[0]).toMatchObject({ x: 516, y: 86 });
    expect(moved.seats[1]).toEqual(draft.seats[1]);
    expect(moveSection(draft, 'tidak-ada', 0, 0)).toBe(draft);
  });

  it('hanya menyisakan elemen yang terlihat di viewport', () => {
    const view = { x: 100, y: 100, width: 200, height: 200 };
    expect(intersects({ x: 0, y: 0, width: 50, height: 50 }, view)).toBe(false);
    expect(intersects({ x: 0, y: 0, width: 50, height: 50 }, view, 60)).toBe(true);
    expect(intersects({ x: 290, y: 290, width: 50, height: 50 }, view)).toBe(true);
    expect(visible([{ x: 150, y: 150, width: 10, height: 10 }, { x: 1000, y: 1000, width: 10, height: 10 }], view).length).toBe(1);
  });

  it('menerapkan delta status tanpa menyentuh kursi lain', () => {
    const updated = applyStatusDelta(map.seats, { seat_map_id: '1', seats: [{ id: '101', status: 'held' }] });
    expect(updated.map((seat) => seat.status)).toEqual(['sold', 'held']);
    expect(updated[0]).toBe(map.seats[0]);
    expect(applyStatusDelta(map.seats, { seat_map_id: '1', seats: [] })).toBe(map.seats);
  });

  it('menyimpan elemen denah (panggung, pintu, teks) bolak-balik', () => {
    const withShapes: SeatMap = {
      ...map,
      shapes: [
        { id: '5', type: 'stage', label: 'PANGGUNG', x: 10, y: 10, width: 480, height: 120, rotation: 0, color: null },
        { id: '6', type: 'circle', label: null, x: 600, y: 300, width: 100, height: 100, rotation: 45.4, color: '#5EC8F2' },
      ],
    };
    const draft = toDraft(withShapes);
    expect(draft.shapes[0]).toMatchObject({ key: '5', color: SHAPE_PRESETS.stage.color, label: 'PANGGUNG' });
    expect(draft.shapes[1]).toMatchObject({ label: '', color: '#5EC8F2' });
    expect(toPayload(draft).shapes).toEqual([
      { type: 'stage', label: 'PANGGUNG', x: 10, y: 10, width: 480, height: 120, rotation: 0, color: '#09090B' },
      { type: 'circle', x: 600, y: 300, width: 100, height: 100, rotation: 45, color: '#5EC8F2' },
    ]);

    const exit = createShape(draft, 'exit', { x: 790, y: 300 });
    expect(exit).toMatchObject({ type: 'exit', label: 'KELUAR', width: 120, height: 44, rotation: 0, x: 680, y: 278 });
  });

  it('memilih warna teks dan warna kursi dari kelas tiket', () => {
    expect(readableText('#09090B')).toBe('#FFFFFF');
    expect(readableText('#FFD9BF')).toBe('#09090B');
    expect(COLOR_SWATCHES).toContain('#FF4D00');
    const statusColors = { available: 'hijau', held: 'kuning', sold: 'oranye', blocked: 'abu' };
    expect(seatFill('available', '#5EC8F2', statusColors)).toBe('#5EC8F2');
    expect(seatFill('available', null, statusColors)).toBe('hijau');
    expect(seatFill('sold', '#5EC8F2', statusColors)).toBe('oranye');
  });
});

test('tribun lengkung: path C di dalam kotak dan pita untuk label', () => {
  expect(curveThickness(160, 420)).toBe(72);
  expect(curvePath(160, 420)).toBe('M160 0A160 210 0 0 0 160 420L160 348A88 138 0 0 1 160 72Z');
  // Kotak terlalu kecil tetap menghasilkan radius positif.
  expect(curvePath(10, 10)).toContain('A5.5 1 0 0 1');
});

test('duplikat elemen digeser dan tetap di dalam kanvas', () => {
  const draft = { width: 400, height: 300, sections: [], seats: [], shapes: [] };
  const shape = { key: 'a', type: 'rect' as const, label: '', x: 340, y: 10, width: 60, height: 40, rotation: 0, color: '#E4E4E7' };
  const copy = duplicateShape(draft, shape);
  expect(copy).toMatchObject({ x: 340, y: 50 });
  expect(copy.key).not.toBe('a');
});

test('labelFlip membalik label hanya saat elemen terbalik', () => {
  expect([0, 90, 91, 180, 270, 271, -90, -180, 450].map(labelFlip)).toEqual([0, 0, 180, 180, 180, 0, 180, 180, 0]);
});

test('insideShape mengenali kotak, lingkaran, dan lengkung', () => {
  expect([insideShape('rect', 100, 100, 50, 50), insideShape('rect', 100, 100, 120, 50)]).toEqual([true, false]);
  expect([insideShape('circle', 100, 100, 50, 50), insideShape('circle', 100, 100, 5, 5)]).toEqual([true, false]);
  // Lengkung terbuka ke kanan: pita di sisi kiri, tengah kosong.
  expect([insideShape('curve', 160, 420, 10, 210), insideShape('curve', 160, 420, 150, 210)]).toEqual([true, false]);
  expect([insideShape('curve-flip', 160, 420, 150, 210), insideShape('curve-flip', 160, 420, 10, 210)]).toEqual([true, false]);
});

test('fillSectionSeats hanya membuat kursi di dalam bentuk dan menomori baris dari A', () => {
  const base = { key: 's', label: 'CAT', ticket_type_id: '3', x: 100, y: 50, width: 160, height: 420, rotation: 0 };
  const rect = fillSectionSeats({ ...base, shape: 'rect' });
  const curve = fillSectionSeats({ ...base, shape: 'curve' });
  expect(curve.length).toBeGreaterThan(0);
  expect(curve.length).toBeLessThan(rect.length);
  expect(curve[0]).toMatchObject({ row_label: 'A', seat_number: 1, label: 'A1', sectionKey: 's', ticket_type_id: '3' });
  expect(curve.every((seat) => insideShape('curve', 160, 420, seat.x - 100 + 14, seat.y - 50 + 14))).toBe(true);
});

test('fillSectionSeats menyusun cincin di lingkaran dan busur cermin di lengkung kanan', () => {
  const base = { key: 'c', label: 'Bulat', ticket_type_id: null, x: 0, y: 0, width: 300, height: 300, rotation: 0 };
  const circle = fillSectionSeats({ ...base, shape: 'circle' });
  const center = (seat: { x: number; y: number }) => Math.hypot(seat.x + 14 - 150, seat.y + 14 - 150);
  // Baris A = cincin terluar, semua kursi berjarak sama dari pusat.
  const ringA = circle.filter((seat) => seat.row_label === 'A').map(center);
  expect(Math.max(...ringA) - Math.min(...ringA)).toBeLessThan(2);
  expect(circle.every((seat) => center(seat) <= 150)).toBe(true);
  expect(fillSectionSeats({ ...base, width: 60, height: 60, shape: 'circle' })).toHaveLength(1);

  const left = fillSectionSeats({ ...base, width: 160, height: 420, shape: 'curve' });
  const right = fillSectionSeats({ ...base, width: 160, height: 420, shape: 'curve-flip' });
  expect(right).toHaveLength(left.length);
  expect(right[0].x).toBe(160 - left[0].x - 28);
  expect(fillSectionSeats({ ...base, width: 10, height: 10, shape: 'curve' })).toEqual([]);
});

test('createSeat menyambung baris terakhir di area, atau membuat kursi lepas', () => {
  const section = { key: 's', label: 'VIP', ticket_type_id: '7', x: 100, y: 100, width: 300, height: 200, shape: 'rect' as const, rotation: 0 };
  const draft = { width: 800, height: 600, sections: [section], seats: [], shapes: [] };
  const first = createSeat(draft, 's', { x: 0, y: 0 });
  expect(first).toMatchObject({ label: 'A1', sectionKey: 's', ticket_type_id: '7', x: 116, y: 136 });
  const second = createSeat({ ...draft, seats: [first] }, 's', { x: 0, y: 0 });
  expect(second).toMatchObject({ label: 'A2', x: 116 + 36, y: 136 });
  const loose = createSeat(draft, null, { x: 400, y: 300 });
  expect(loose).toMatchObject({ label: 'A1', sectionKey: null, ticket_type_id: null, x: 386, y: 286 });
  const odd = createSeat({ ...draft, seats: [{ ...first, row_label: null, seat_number: null }] }, 's', { x: 0, y: 0 });
  expect(odd.label).toBe('A1');
});

test('rotateSection memutar posisi kursi terhadap pusat area, duplicateSection menyalin area dan kursi', () => {
  const section = { key: 's', label: 'VIP', ticket_type_id: null, x: 0, y: 0, width: 200, height: 100, shape: 'rect' as const, rotation: 0 };
  const seat = { key: 'k', sectionKey: 's', label: 'A1', row_label: 'A', seat_number: 1, ticket_type_id: null, x: 136, y: 36, width: 28, height: 28, status: 'available' as const };
  const loose = { ...seat, key: 'l', sectionKey: null };
  const draft = { width: 800, height: 600, sections: [section], seats: [seat, loose], shapes: [] };
  const turned = rotateSection(draft, 's', 180);
  expect(turned.sections[0].rotation).toBe(180);
  expect(turned.seats[0]).toMatchObject({ x: 36, y: 36 });
  expect(turned.seats[1]).toBe(loose);
  expect(rotateSection(draft, 'x', 90)).toBe(draft);

  const copied = duplicateSection(draft, 's');
  expect(copied.draft.sections[1]).toMatchObject({ label: 'VIP 1', x: 40, y: 40, key: copied.key });
  expect(copied.draft.seats.filter((item) => item.sectionKey === copied.key)).toEqual([expect.objectContaining({ x: 176, y: 76, row_label: 'B', label: 'B1' })]);
  const noNumber = duplicateSection({ ...draft, seats: [{ ...seat, seat_number: null }, { ...seat, key: 'k2', seat_number: null }] }, 's');
  expect(noNumber.draft.seats.slice(2).map((item) => item.label)).toEqual(['B', 'B']);
  expect(duplicateSection(draft, 'x')).toEqual({ draft, key: null });

  const filled = fillSectionSeats({ ...section, rotation: 90 });
  expect(filled.every((item) => item.x + 14 >= 50 - 1 && item.x + 14 <= 150 + 1)).toBe(true);
});

test('toPayload membulatkan angka desimal dan menjepit koordinat negatif', () => {
  const payload = toPayload({
    width: 800.4, height: 600, sections: [],
    seats: [{ key: 'k', sectionKey: null, label: 'A1', row_label: 'A', seat_number: 1, ticket_type_id: null, x: -3.2, y: 10.6, width: 28, height: 0.2, status: 'available' }],
    shapes: [{ key: 'p', type: 'stage', label: '', x: 12.5, y: 0, width: 199.7, height: 80.2, rotation: 44.6, color: '#000' }],
  });
  expect(payload.width).toBe(800);
  expect(payload.seats[0]).toMatchObject({ x: 0, y: 11, height: 1 });
  expect(payload.shapes[0]).toMatchObject({ x: 13, width: 200, height: 80, rotation: 45 });
});

test('sectionAt memperhitungkan bentuk, putaran, dan area teratas', () => {
  const box = { key: 'a', label: 'A', ticket_type_id: null, x: 0, y: 0, width: 200, height: 100, shape: 'rect' as const, rotation: 0 };
  const top = { ...box, key: 'b', x: 50 };
  expect(sectionAt([box, top], { x: 100, y: 50 })?.key).toBe('b');
  expect(sectionAt([box], { x: 300, y: 50 })).toBeNull();
  // Diputar 90°: kotak 200×100 menjadi tegak, titik (100, 130) kini di dalam.
  expect(sectionAt([{ ...box, rotation: 90 }], { x: 100, y: 130 })?.key).toBe('a');
  expect(sectionAt([box], { x: 100, y: 130 })).toBeNull();
  // Lubang lengkung bukan bagian area.
  expect(sectionAt([{ ...box, width: 160, height: 420, shape: 'curve' }], { x: 150, y: 210 })).toBeNull();
});

test('rotatePoint, SECTION_SHAPES, nextSeatLabel tanpa label baris, rotateSection dengan area lain', () => {
  const p = rotatePoint({ x: 10, y: 0 }, 0, 0, 90);
  expect(p.x).toBeCloseTo(0);
  expect(p.y).toBeCloseTo(10);
  expect(SECTION_SHAPES.map(({ value }) => value)).toEqual(['rect', 'circle', 'curve', 'curve-flip']);
  const seat = { key: 'k', x: 0, y: 0, width: 20, height: 20, sectionKey: 's', row_label: null, seat_number: null } as never;
  expect(nextSeatLabel([seat], 's')).toMatchObject({ row: 'A', number: 1 });
  expect(nextSeatLabel([{ ...(seat as object), row_label: 'B' } as never], 's')).toMatchObject({ row: 'B', number: 1 });
  const section = { key: 's', x: 0, y: 0, width: 100, height: 100, rotation: 0, shape: 'rect' } as never;
  const other = { key: 'o', x: 200, y: 0, width: 50, height: 50, rotation: 0, shape: 'rect' } as never;
  const draft = { width: 1000, height: 1000, sections: [section, other], seats: [], shapes: [] } as never;
  expect(rotateSection(draft, 's', 90).sections[1]).toBe(other);
});
