import type { SectionShape, Seat, SeatMap, SeatMapPayload, SeatShapeType, SeatStatus, SeatStatusDelta } from '@/types/dashboard';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DraftSection extends Rect {
  key: string;
  label: string;
  ticket_type_id: string | null;
  shape: SectionShape;
  rotation: number;
}

export interface DraftSeat extends Rect {
  key: string;
  sectionKey: string | null;
  label: string;
  row_label: string | null;
  seat_number: number | null;
  ticket_type_id: string | null;
  status: 'available' | 'blocked';
}

export interface DraftShape extends Rect {
  key: string;
  type: SeatShapeType;
  label: string;
  rotation: number;
  color: string;
}

export interface SeatMapDraft {
  width: number;
  height: number;
  sections: DraftSection[];
  seats: DraftSeat[];
  shapes: DraftShape[];
}

/** Elemen denah yang lazim di venue, dengan ukuran dan warna awal. */
export const SHAPE_PRESETS: Record<SeatShapeType, { name: string; label: string; width: number; height: number; color: string }> = {
  stage: { name: 'Panggung', label: 'PANGGUNG', width: 480, height: 120, color: '#09090B' },
  standing: { name: 'Area berdiri', label: 'FESTIVAL', width: 360, height: 220, color: '#FFD9BF' },
  entrance: { name: 'Pintu masuk', label: 'MASUK', width: 120, height: 44, color: '#FF7A00' },
  exit: { name: 'Pintu keluar', label: 'KELUAR', width: 120, height: 44, color: '#FF4D00' },
  booth: { name: 'FOH / sound', label: 'FOH', width: 140, height: 90, color: '#27272A' },
  toilet: { name: 'Toilet', label: 'WC', width: 100, height: 80, color: '#A1A1AA' },
  bar: { name: 'Bar / F&B', label: 'BAR', width: 160, height: 70, color: '#FFB27A' },
  text: { name: 'Teks', label: 'Label', width: 180, height: 40, color: '#09090B' },
  rect: { name: 'Kotak', label: '', width: 160, height: 100, color: '#E4E4E7' },
  circle: { name: 'Lingkaran', label: '', width: 120, height: 120, color: '#E4E4E7' },
  curve: { name: 'Tribun lengkung', label: 'CAT', width: 160, height: 420, color: '#FFB27A' },
};

/**
 * Path SVG tribun berbentuk "C" di dalam kotak w×h (titik 0,0 di kiri atas), terbuka ke kanan.
 * Lebar mengatur dalamnya lengkung, tinggi panjangnya; putar 180° untuk sisi seberang.
 */
/** Tebal pita tribun lengkung; label diletakkan di pita ini, bukan di tengah huruf C yang kosong. */
/** 180 bila elemen diputar sampai terbalik, agar label dibalik lagi dan tetap terbaca. */
export const labelFlip = (rotation: number) => { const r = ((rotation % 360) + 360) % 360; return r > 90 && r <= 270 ? 180 : 0; };

export const curveThickness = (width: number, height: number) => Math.min(width, height) * 0.45;

export function curvePath(width: number, height: number) {
  const t = curveThickness(width, height);
  const rx = Math.max(width - t, 1);
  const ry = Math.max(height / 2 - t, 1);
  return `M${width} 0A${width} ${height / 2} 0 0 0 ${width} ${height}L${width} ${height - t}A${rx} ${ry} 0 0 1 ${width} ${t}Z`;
}

/** Palet cepat untuk warna kelas tiket dan elemen. */
export const COLOR_SWATCHES = ['#FF4D00', '#FF7A00', '#FFB27A', '#FFD9BF', '#09090B', '#52525B', '#A1A1AA', '#E4E4E7'];

/** Warna teks yang terbaca di atas warna latar (#RRGGBB). */
export function readableText(background: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? '#09090B' : '#FFFFFF';
}

/** Kursi tersedia memakai warna kelas tiketnya; status lain tetap memakai warna status. */
export function seatFill(status: SeatStatus, ticketColor: string | null | undefined, statusColors: Record<SeatStatus, string>) {
  return status === 'available' && ticketColor ? ticketColor : statusColors[status];
}

export const DEFAULT_MAP_SIZE = { width: 1600, height: 1000 };
export const SEAT_SIZE = 28;
const SEAT_GAP = 8;
const SECTION_PADDING = 16;
const SECTION_HEADER = 36;

let sequence = 0;
/** Kunci sementara untuk area/kursi baru sebelum disimpan backend. */
export const tempKey = () => `new-${++sequence}`;

/** 0 → A, 25 → Z, 26 → AA. */
export function rowLabel(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : rowLabel(Math.floor(index / 26) - 1) + letter;
}

export function uniqueLabel(taken: string[], base: string) {
  const used = new Set(taken);
  let n = 1;
  while (used.has(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** Geser kotak agar tetap berada di dalam kanvas. */
export function clampRect<T extends Rect>(rect: T, bounds: { width: number; height: number }): T {
  return { ...rect, x: Math.round(clamp(rect.x, 0, bounds.width - rect.width)), y: Math.round(clamp(rect.y, 0, bounds.height - rect.height)) };
}

export function toDraft(map: SeatMap | null): SeatMapDraft {
  if (!map) return { ...DEFAULT_MAP_SIZE, sections: [], seats: [], shapes: [] };
  return {
    width: map.width,
    height: map.height,
    sections: map.sections.map(({ id, label, ticket_type_id, x, y, width, height, shape, rotation }) => ({
      key: String(id), label, ticket_type_id: ticket_type_id ? String(ticket_type_id) : null, x, y, width, height, shape: shape ?? 'rect', rotation: rotation ?? 0,
    })),
    seats: map.seats.map((seat) => ({
      key: String(seat.id),
      sectionKey: seat.section_id ? String(seat.section_id) : null,
      label: seat.label,
      row_label: seat.row_label,
      seat_number: seat.seat_number,
      ticket_type_id: seat.ticket_type_id ? String(seat.ticket_type_id) : null,
      x: seat.x,
      y: seat.y,
      width: seat.width,
      height: seat.height,
      // Editor hanya mengatur tersedia/diblokir; held/sold dikelola reservasi.
      status: seat.status === 'blocked' ? 'blocked' : 'available',
    })),
    shapes: (map.shapes ?? []).map(({ id, type, label, x, y, width, height, rotation, color }) => ({
      key: String(id), type, label: label ?? '', x, y, width, height, rotation, color: color ?? SHAPE_PRESETS[type].color,
    })),
  };
}

// Backend hanya menerima bilangan bulat; koordinat minimal 0, ukuran minimal 1.
const pos = (value: number) => Math.max(0, Math.round(value));
const len = (value: number) => Math.max(1, Math.round(value));

export function toPayload(draft: SeatMapDraft): SeatMapPayload {
  const labels = new Map(draft.sections.map((section) => [section.key, section.label]));
  return {
    width: len(draft.width),
    height: len(draft.height),
    sections: draft.sections.map(({ label, ticket_type_id, x, y, width, height, shape, rotation }, index) => ({
      label, ...(ticket_type_id && { ticket_type_id }), x: pos(x), y: pos(y), width: len(width), height: len(height), shape, rotation: Math.round(rotation), sort_order: index,
    })),
    seats: draft.seats.map((seat) => ({
      label: seat.label,
      ...(seat.sectionKey && labels.has(seat.sectionKey) && { section_label: labels.get(seat.sectionKey) }),
      ...(seat.ticket_type_id && { ticket_type_id: seat.ticket_type_id }),
      ...(seat.row_label && { row_label: seat.row_label }),
      ...(seat.seat_number && { seat_number: seat.seat_number }),
      x: pos(seat.x),
      y: pos(seat.y),
      width: len(seat.width),
      height: len(seat.height),
      status: seat.status,
    })),
    shapes: draft.shapes.map(({ type, label, x, y, width, height, rotation, color }) => ({
      type, ...(label && { label }), x: pos(x), y: pos(y), width: len(width), height: len(height), rotation: Math.round(rotation), color,
    })),
  };
}

export function createShape(draft: SeatMapDraft, type: SeatShapeType, at: { x: number; y: number }): DraftShape {
  const { label, width, height, color } = SHAPE_PRESETS[type];
  return clampRect({ key: tempKey(), type, label, x: at.x - width / 2, y: at.y - height / 2, width, height, rotation: 0, color }, draft);
}

/** Salinan elemen, digeser sedikit agar tidak menumpuk persis. */
export function duplicateShape(draft: SeatMapDraft, shape: DraftShape): DraftShape {
  return clampRect({ ...shape, key: tempKey(), x: shape.x + 40, y: shape.y + 40 }, draft);
}

export function createSection(draft: SeatMapDraft, at: { x: number; y: number }): DraftSection {
  return clampRect({
    key: tempKey(),
    label: uniqueLabel(draft.sections.map(({ label }) => label), 'Area'),
    ticket_type_id: null,
    shape: 'rect',
    rotation: 0,
    x: at.x,
    y: at.y,
    width: 360,
    height: 220,
  }, draft);
}

export const SECTION_SHAPES: { value: SectionShape; name: string }[] = [
  { value: 'rect', name: 'Kotak' },
  { value: 'circle', name: 'Lingkaran' },
  { value: 'curve', name: 'Lengkung kiri' },
  { value: 'curve-flip', name: 'Lengkung kanan' },
];

/** Titik (relatif ke pojok kiri atas area) berada di dalam bentuk area. */
export function insideShape(shape: SectionShape, width: number, height: number, px: number, py: number) {
  const ellipse = (cx: number, rx: number, ry: number) => ((px - cx) / rx) ** 2 + ((py - height / 2) / ry) ** 2 <= 1;
  if (shape === 'circle') return ellipse(width / 2, width / 2, height / 2);
  if (shape === 'rect') return px >= 0 && py >= 0 && px <= width && py <= height;
  if (shape === 'curve-flip') return insideShape('curve', width, height, width - px, py);
  const t = curveThickness(width, height);
  return ellipse(width, width, height / 2) && !ellipse(width, Math.max(width - t, 1), Math.max(height / 2 - t, 1));
}

/** Nomor kursi berikutnya di baris terakhir sebuah area (atau kursi lepas bila null). */
export function nextSeatLabel(seats: DraftSeat[], sectionKey: string | null) {
  const siblings = seats.filter((seat) => seat.sectionKey === sectionKey);
  const row = siblings.length ? siblings[siblings.length - 1].row_label ?? 'A' : 'A';
  const inRow = siblings.filter((seat) => seat.row_label === row);
  const number = Math.max(0, ...inRow.map((seat) => seat.seat_number ?? 0)) + 1;
  return { row, number, inRow };
}

/** Satu kursi baru: di area, menyambung baris terakhir di sebelah kanan kursi terakhirnya; tanpa area, di titik `at`. */
export function createSeat(draft: SeatMapDraft, sectionKey: string | null, at: { x: number; y: number }): DraftSeat {
  const section = draft.sections.find((item) => item.key === sectionKey) ?? null;
  const { row, number, inRow } = nextSeatLabel(draft.seats, section?.key ?? null);
  const last = inRow[inRow.length - 1];
  const position = last
    ? { x: last.x + SEAT_SIZE + SEAT_GAP, y: last.y }
    : section ? { x: section.x + SECTION_PADDING, y: section.y + SECTION_HEADER } : { x: at.x - SEAT_SIZE / 2, y: at.y - SEAT_SIZE / 2 };
  return clampRect({
    key: tempKey(), sectionKey: section?.key ?? null, label: `${row}${number}`, row_label: row, seat_number: number,
    ticket_type_id: section?.ticket_type_id ?? null, ...position, width: SEAT_SIZE, height: SEAT_SIZE, status: 'available',
  }, draft);
}

/** Titik-titik berjarak sama di sepanjang busur elips (sudut a0..a1); jarak dihitung dari panjang busur. */
function pointsOnEllipse(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, step: number, closed: boolean) {
  const samples = 360;
  const pts = Array.from({ length: samples + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / samples;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
  const lengths = [0];
  for (let i = 1; i < pts.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = lengths[samples];
  const count = Math.floor(total / step);
  // Busur terbuka: sisa panjang dibagi rata ke kedua ujung. Lingkaran penuh: jarak dibagi rata.
  const gap = closed ? total / count : step;
  const offset = closed ? 0 : (total - count * step) / 2 + step / 2;
  return Array.from({ length: count }, (_, j) => {
    const target = offset + j * gap;
    let i = 1;
    while (i < samples && lengths[i] < target) i += 1;
    const t = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t };
  });
}

/** Pusat kursi per baris (relatif ke area) mengikuti bentuk: grid, cincin, atau busur. */
function seatRows(shape: SectionShape, width: number, height: number) {
  const step = SEAT_SIZE + SEAT_GAP;
  const half = SEAT_SIZE / 2;
  const rows: { x: number; y: number }[][] = [];
  if (shape === 'rect') {
    for (let y = SEAT_GAP + half; y + half <= height - SEAT_GAP; y += step) {
      const row: { x: number; y: number }[] = [];
      for (let x = SEAT_GAP + half; x + half <= width - SEAT_GAP; x += step) row.push({ x, y });
      rows.push(row);
    }
  } else if (shape === 'circle') {
    // Cincin dari luar ke dalam; sisa ruang di tengah diisi satu kursi.
    for (let d = SEAT_GAP + half; ; d += step) {
      const rx = width / 2 - d;
      const ry = height / 2 - d;
      if (Math.min(rx, ry) < step / 2) {
        if (Math.min(rx, ry) > -half) rows.push([{ x: width / 2, y: height / 2 }]);
        break;
      }
      rows.push(pointsOnEllipse(width / 2, height / 2, rx, ry, -Math.PI / 2, Math.PI * 1.5, step, true));
    }
  } else {
    // Busur sejajar lengkungan, dari tepi luar ke dalam pita; ujung busur dijaga tetap di dalam area.
    const t = curveThickness(width, height);
    for (let d = SEAT_GAP + half; d <= t - half; d += step) {
      const rx = width - d;
      const ry = height / 2 - d;
      const limit = Math.acos(Math.min(1, half / Math.max(rx, 1)));
      const row = pointsOnEllipse(width, height / 2, rx, ry, Math.PI - limit, Math.PI + limit, step, false)
        .reverse();
      rows.push(shape === 'curve-flip' ? row.map((p) => ({ x: width - p.x, y: p.y })) : row);
    }
  }
  return rows.filter((row) => row.length);
}

/** Isi seluruh area dengan kursi yang mengikuti bentuknya; baris dinomori dari A (baris luar dulu). */
export function fillSectionSeats(section: DraftSection): DraftSeat[] {
  const cx = section.x + section.width / 2;
  const cy = section.y + section.height / 2;
  return seatRows(section.shape, section.width, section.height).flatMap((row, r) => {
    const label = rowLabel(r);
    return row.map((local) => rotatePoint({ x: section.x + local.x, y: section.y + local.y }, cx, cy, section.rotation)).map((p, i) => ({
      key: tempKey(), sectionKey: section.key, label: `${label}${i + 1}`, row_label: label, seat_number: i + 1,
      ticket_type_id: section.ticket_type_id,
      x: Math.round(p.x - SEAT_SIZE / 2), y: Math.round(p.y - SEAT_SIZE / 2),
      width: SEAT_SIZE, height: SEAT_SIZE, status: 'available' as const,
    }));
  });
}

/** Susun blok kursi baris × kolom di dalam area, melanjutkan baris terakhir yang ada. */
export function generateSeatBlock(section: DraftSection, existing: DraftSeat[], rows: number, cols: number): DraftSeat[] {
  const inSection = existing.filter((seat) => seat.sectionKey === section.key);
  const usedRows = new Set(inSection.map((seat) => seat.row_label));
  let firstRow = 0;
  while (usedRows.has(rowLabel(firstRow))) firstRow += 1;
  const top = inSection.length
    ? Math.max(...inSection.map((seat) => seat.y + seat.height)) + SEAT_GAP
    : section.y + SECTION_HEADER;

  return Array.from({ length: rows * cols }, (_, index) => {
    const row = Math.floor(index / cols);
    const number = (index % cols) + 1;
    const label = rowLabel(firstRow + row);
    return {
      key: tempKey(),
      sectionKey: section.key,
      label: `${label}${number}`,
      row_label: label,
      seat_number: number,
      ticket_type_id: section.ticket_type_id,
      x: section.x + SECTION_PADDING + (number - 1) * (SEAT_SIZE + SEAT_GAP),
      y: top + row * (SEAT_SIZE + SEAT_GAP),
      width: SEAT_SIZE,
      height: SEAT_SIZE,
      status: 'available',
    };
  });
}

/** Ukuran area minimum agar seluruh kursinya muat. */
export function fitSectionToSeats(section: DraftSection, seats: DraftSeat[]): DraftSection {
  const own = seats.filter((seat) => seat.sectionKey === section.key);
  if (!own.length) return section;
  return {
    ...section,
    width: Math.max(section.width, Math.max(...own.map((seat) => seat.x + seat.width)) - section.x + SECTION_PADDING),
    height: Math.max(section.height, Math.max(...own.map((seat) => seat.y + seat.height)) - section.y + SECTION_PADDING),
  };
}

/** Pindahkan area beserta seluruh kursinya; posisi dijepit ke kanvas. */
export function moveSection(draft: SeatMapDraft, key: string, x: number, y: number): SeatMapDraft {
  const section = draft.sections.find((item) => item.key === key);
  if (!section) return draft;
  const moved = clampRect({ ...section, x, y }, draft);
  const dx = moved.x - section.x;
  const dy = moved.y - section.y;
  return {
    ...draft,
    sections: draft.sections.map((item) => (item.key === key ? moved : item)),
    seats: draft.seats.map((seat) => (seat.sectionKey === key ? { ...seat, x: seat.x + dx, y: seat.y + dy } : seat)),
  };
}

export function rotatePoint(p: { x: number; y: number }, cx: number, cy: number, degrees: number) {
  const a = (degrees * Math.PI) / 180;
  const dx = p.x - cx;
  const dy = p.y - cy;
  return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
}

/** Area teratas yang memuat titik ini (memperhitungkan bentuk dan putaran area), atau null. */
export function sectionAt(sections: DraftSection[], point: { x: number; y: number }) {
  for (let i = sections.length - 1; i >= 0; i -= 1) {
    const section = sections[i];
    const local = rotatePoint(point, section.x + section.width / 2, section.y + section.height / 2, -section.rotation);
    if (insideShape(section.shape, section.width, section.height, local.x - section.x, local.y - section.y)) return section;
  }
  return null;
}

/** Putar area ke sudut baru; posisi kursinya ikut berputar terhadap pusat area. */
export function rotateSection(draft: SeatMapDraft, key: string, rotation: number): SeatMapDraft {
  const section = draft.sections.find((item) => item.key === key);
  if (!section) return draft;
  const cx = section.x + section.width / 2;
  const cy = section.y + section.height / 2;
  const delta = rotation - section.rotation;
  return {
    ...draft,
    sections: draft.sections.map((item) => (item.key === key ? { ...item, rotation } : item)),
    seats: draft.seats.map((seat) => {
      if (seat.sectionKey !== key) return seat;
      const p = rotatePoint({ x: seat.x + seat.width / 2, y: seat.y + seat.height / 2 }, cx, cy, delta);
      return { ...seat, x: Math.round(p.x - seat.width / 2), y: Math.round(p.y - seat.height / 2) };
    }),
  };
}

/** Salin area beserta kursinya, digeser 40px; nama area dibuat unik. */
export function duplicateSection(draft: SeatMapDraft, key: string): { draft: SeatMapDraft; key: string | null } {
  const section = draft.sections.find((item) => item.key === key);
  if (!section) return { draft, key: null };
  const copy = { ...section, key: tempKey(), label: uniqueLabel(draft.sections.map(({ label }) => label), section.label), x: section.x + 40, y: section.y + 40 };
  // Baris salinan memakai huruf baris berikutnya yang belum dipakai di denah agar label kursi tidak kembar.
  const used = new Set(draft.seats.map((seat) => seat.row_label));
  const rows = new Map<string | null, string>();
  let next = 0;
  const seats = draft.seats.filter((seat) => seat.sectionKey === key).map((seat) => {
    if (!rows.has(seat.row_label)) {
      while (used.has(rowLabel(next))) next += 1;
      rows.set(seat.row_label, rowLabel(next));
      used.add(rowLabel(next));
    }
    const row = rows.get(seat.row_label);
    return { ...seat, key: tempKey(), sectionKey: copy.key, row_label: row, label: `${row}${seat.seat_number ?? ''}`, x: seat.x + 40, y: seat.y + 40 };
  });
  return { draft: { ...draft, sections: [...draft.sections, copy], seats: [...draft.seats, ...seats] }, key: copy.key };
}

export function intersects(item: Rect, view: Rect, margin = 0) {
  return item.x + item.width >= view.x - margin
    && item.x <= view.x + view.width + margin
    && item.y + item.height >= view.y - margin
    && item.y <= view.y + view.height + margin;
}

/** Culling: hanya elemen yang beririsan dengan viewport yang dirender. */
export function visible<T extends Rect>(items: T[], view: Rect, margin = 64) {
  return items.filter((item) => intersects(item, view, margin));
}

/** Terapkan delta status realtime tanpa memuat ulang denah. */
export function applyStatusDelta(seats: Seat[], delta: SeatStatusDelta): Seat[] {
  const changes = new Map(delta.seats.map(({ id, status }) => [String(id), status]));
  if (!changes.size) return seats;
  return seats.map((seat) => (changes.has(String(seat.id)) ? { ...seat, status: changes.get(String(seat.id))! } : seat));
}
