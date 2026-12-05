import { ApiError } from '@/lib/api';
import { createSeatMapEditorStore } from '../seatMapEditorStore';
import { fetchOrganizerSeatMap, saveOrganizerSeatMap } from '@/services/dashboardService';
import type { SeatMap } from '@/types/dashboard';

jest.mock('@/services/dashboardService', () => ({
  fetchOrganizerSeatMap: jest.fn(),
  saveOrganizerSeatMap: jest.fn(),
}));

const map: SeatMap = {
  id: '1',
  width: 800,
  height: 600,
  version: 1,
  sections: [{ id: '10', label: 'VIP', ticket_type_id: null, x: 0, y: 0, width: 300, height: 200, sort_order: 0 }],
  seats: [
    { id: '100', section_id: '10', ticket_type_id: null, label: 'A1', row_label: 'A', seat_number: 1, x: 16, y: 36, width: 28, height: 28, status: 'available' },
    { id: '101', section_id: null, ticket_type_id: null, label: 'B1', row_label: 'B', seat_number: 1, x: 500, y: 500, width: 28, height: 28, status: 'available' },
  ],
};

async function loaded(source: SeatMap | null = map) {
  if (source) jest.mocked(fetchOrganizerSeatMap).mockResolvedValue(source);
  else jest.mocked(fetchOrganizerSeatMap).mockRejectedValue(new ApiError('Tidak ditemukan', { status: 404 }));
  const store = createSeatMapEditorStore('5');
  await store.getState().load();
  return store;
}

beforeEach(() => jest.resetAllMocks());

test('memuat denah server, atau kanvas kosong bila belum ada', async () => {
  const store = await loaded();
  expect(fetchOrganizerSeatMap).toHaveBeenCalledWith('5');
  expect(store.getState()).toMatchObject({ status: 'ready', dirty: false });
  expect(store.getState().draft.seats).toHaveLength(2);

  const empty = await loaded(null);
  expect(empty.getState().draft).toMatchObject({ width: 1600, height: 1000, sections: [], seats: [] });

  jest.mocked(fetchOrganizerSeatMap).mockRejectedValue(new Error('server mati'));
  const failed = createSeatMapEditorStore('5');
  await failed.getState().load();
  expect(failed.getState().status).toBe('error');
});

test('mengelola area: tambah, ubah, pindah, isi kursi, hapus', async () => {
  const store = await loaded();
  const state = () => store.getState();

  state().addSection({ x: 400, y: 300 });
  const added = state().draft.sections[1];
  expect(added.label).toBe('Area 1');
  expect(state()).toMatchObject({ dirty: true, selectedSection: added.key, selectedSeats: [] });

  state().updateSection('10', { label: 'VVIP', ticket_type_id: '7' });
  expect(state().draft.sections[0]).toMatchObject({ label: 'VVIP', ticket_type_id: '7' });
  expect(state().draft.seats[0].ticket_type_id).toBe('7');
  expect(state().draft.seats[1].ticket_type_id).toBeNull();
  state().updateSection('10', { width: 320 });
  expect(state().draft.seats[0].ticket_type_id).toBe('7');

  state().moveSection('10', 10, 20);
  expect(state().draft.seats[0]).toMatchObject({ x: 26, y: 56 });

  state().addSeatBlock(added.key, 2, 4);
  expect(state().draft.seats.filter((seat) => seat.sectionKey === added.key)).toHaveLength(8);
  state().addSeatBlock(added.key, 0, 4);
  state().addSeatBlock('tidak-ada', 1, 1);
  expect(state().draft.seats).toHaveLength(10);

  state().deleteSection(added.key);
  expect(state().draft.sections).toHaveLength(1);
  expect(state().draft.seats).toHaveLength(2);
  expect(state().selectedSection).toBeNull();

  state().setCanvasSize(100, 1234.6);
  expect(state().draft).toMatchObject({ width: 200, height: 1235 });
});

test('mengatur kursi terpilih: pindah, status, kelas tiket, hapus', async () => {
  const store = await loaded();
  const state = () => store.getState();

  state().moveSeat('100', 2000, 40);
  expect(state().draft.seats[0]).toMatchObject({ x: 772, y: 40 });
  expect(state().draft.seats[1]).toMatchObject({ x: 500, y: 500 });

  state().setSelectedStatus('blocked');
  expect(state().draft.seats[0].status).toBe('available');

  state().selectSection('10');
  state().selectSeats(['100']);
  state().selectSeats(['100', 'x'], true);
  expect(state()).toMatchObject({ selectedSeats: ['100', 'x'], selectedSection: null });
  state().selectSeats(['100']);

  state().setSelectedStatus('blocked');
  state().setSelectedTicketType('9');
  expect(state().draft.seats[0]).toMatchObject({ status: 'blocked', ticket_type_id: '9' });
  expect(state().draft.seats[1]).toMatchObject({ status: 'available', ticket_type_id: null });

  state().deleteSelectedSeats();
  expect(state().draft.seats).toHaveLength(1);
  expect(state().selectedSeats).toEqual([]);
  state().deleteSelectedSeats();
});

test('kursi yang diseret masuk atau keluar area mengikuti area tempat dilepas', async () => {
  const store = await loaded();
  const state = () => store.getState();
  state().updateSection('10', { ticket_type_id: '7' });
  state().moveSeat('101', 100, 100);
  expect(state().draft.seats.find((seat) => seat.key === '101')).toMatchObject({ sectionKey: '10', ticket_type_id: '7', label: 'A2', row_label: 'A', seat_number: 2 });
  // Digeser di dalam area yang sama: label tetap.
  state().moveSeat('101', 120, 100);
  expect(state().draft.seats.find((seat) => seat.key === '101').label).toBe('A2');
  state().moveSeat('101', 600, 400);
  expect(state().draft.seats.find((seat) => seat.key === '101')).toMatchObject({ sectionKey: null, ticket_type_id: '7', label: 'A1' });
});

test('menyimpan denah dan menampilkan error backend', async () => {
  const store = await loaded();
  const state = () => store.getState();
  state().moveSeat('100', 50, 50);

  jest.mocked(saveOrganizerSeatMap).mockResolvedValueOnce({ ...map, version: 2 });
  await expect(state().save()).resolves.toBe(true);
  expect(saveOrganizerSeatMap).toHaveBeenCalledWith('5', expect.objectContaining({ width: 800, seats: expect.arrayContaining([expect.objectContaining({ x: 50, y: 50 })]) }));
  expect(state()).toMatchObject({ dirty: false, saving: false, error: null });

  jest.mocked(saveOrganizerSeatMap).mockRejectedValueOnce(new ApiError('Validasi gagal', { status: 400, errors: [{ field: 'seats', message: 'Minimal satu kursi' }] }));
  await expect(state().save()).resolves.toBe(false);
  expect(state()).toMatchObject({ error: 'Validasi gagal', fieldErrors: { seats: 'Minimal satu kursi' }, saving: false });

  jest.mocked(saveOrganizerSeatMap).mockRejectedValueOnce('putus');
  await state().save();
  expect(state().error).toBe('Denah gagal disimpan.');

  store.setState({ saving: true });
  await expect(state().save()).resolves.toBe(false);
});

test('mengelola elemen denah: tambah, ubah, pilih, hapus', async () => {
  const store = await loaded();
  const state = () => store.getState();

  state().addShape('stage', { x: 400, y: 60 });
  const stage = state().draft.shapes[0];
  expect(stage).toMatchObject({ type: 'stage', label: 'PANGGUNG', x: 160, y: 0 });
  expect(state()).toMatchObject({ selectedShape: stage.key, selectedSection: null, dirty: true });

  state().addShape('toilet', { x: 700, y: 500 });
  const toilet = state().draft.shapes[1];
  state().updateShape(stage.key, { label: 'MAIN STAGE', color: '#FF4D00', rotation: 15, width: 500 });
  expect(state().draft.shapes[0]).toMatchObject({ label: 'MAIN STAGE', color: '#FF4D00', rotation: 15, width: 500 });
  expect(state().draft.shapes[1]).toBe(toilet);

  state().selectSection('10');
  expect(state().selectedShape).toBeNull();
  state().selectShape(toilet.key);
  expect(state()).toMatchObject({ selectedShape: toilet.key, selectedSection: null, selectedSeats: [] });
  state().selectSeats(['100']);
  expect(state().selectedShape).toBeNull();

  state().deleteShape(stage.key);
  expect(state().draft.shapes.map((shape) => shape.type)).toEqual(['toilet']);
  expect(state().selectedShape).toBeNull();

  // Duplikat: salinan bergeser 40px dan langsung terpilih; key tak dikenal diabaikan.
  state().duplicateShape(toilet.key);
  const copy = state().draft.shapes[1];
  expect(copy).toMatchObject({ type: 'toilet', x: toilet.x + 40, y: toilet.y + 40 });
  expect(copy.key).not.toBe(toilet.key);
  expect(state().selectedShape).toBe(copy.key);
  state().duplicateShape('tidak-ada');
  expect(state().draft.shapes).toHaveLength(2);
});

test('mengisi area berbentuk dengan kursi baru menggantikan kursi lama', async () => {
  const store = await loaded();
  const section = store.getState().draft.sections[0];
  store.getState().updateSection(section.key, { shape: 'circle' });
  store.getState().fillSection(section.key);
  const own = store.getState().draft.seats.filter((seat) => seat.sectionKey === section.key);
  expect(own.length).toBeGreaterThan(0);
  expect(own.every((seat) => seat.key.startsWith('new-'))).toBe(true);
  const before = store.getState().draft.seats.length;
  store.getState().fillSection('tidak-ada');
  expect(store.getState().draft.seats).toHaveLength(before);
});

test('menambah kursi satu per satu ke area atau sebagai kursi lepas', async () => {
  const store = await loaded();
  const section = store.getState().draft.sections[0];
  store.getState().selectSection(section.key);
  const before = store.getState().draft.seats.length;
  store.getState().addSeat(section.key, { x: 0, y: 0 });
  expect(store.getState().draft.seats).toHaveLength(before + 1);
  expect(store.getState().selectedSection).toBe(section.key);
  store.getState().addSeat(null, { x: 300, y: 300 });
  const loose = store.getState().draft.seats.at(-1);
  expect(loose.sectionKey).toBeNull();
  expect(store.getState().selectedSeats).toEqual([loose.key]);
});

test('menduplikat dan memutar area', async () => {
  const store = await loaded();
  const section = store.getState().draft.sections[0];
  store.getState().rotateSection(section.key, 90);
  expect(store.getState().draft.sections[0].rotation).toBe(90);
  store.getState().duplicateSection(section.key);
  expect(store.getState().draft.sections).toHaveLength(2);
  expect(store.getState().selectedSection).toBe(store.getState().draft.sections[1].key);
  store.getState().duplicateSection('tidak-ada');
  expect(store.getState().draft.sections).toHaveLength(2);
});

test('mengganti seluruh draf dari impor gambar', async () => {
  const store = await loaded();
  store.getState().selectSection(store.getState().draft.sections[0].key);
  const draft = { width: 400, height: 300, sections: [], seats: [], shapes: [] };
  store.getState().replaceDraft(draft);
  expect(store.getState()).toMatchObject({ draft, dirty: true, selectedSection: null, selectedSeats: [], selectedShape: null });
});
