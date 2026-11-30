import { ApiError } from '@/lib/api';
import { approveAdminEvent, rejectAdminEvent } from '@/services/dashboardService';
import { createAdminApprovalStore } from '../adminApprovalStore';

jest.mock('@/services/dashboardService', () => ({ approveAdminEvent: jest.fn(), rejectAdminEvent: jest.fn() }));
const approve = jest.mocked(approveAdminEvent);
const reject = jest.mocked(rejectAdminEvent);

test('menyetujui event dan menolak aksi ganda selama proses', async () => {
  approve.mockResolvedValueOnce({} as never);
  const store = createAdminApprovalStore();
  const pending = store.getState().approve('7');
  expect(store.getState().busy).toBe(true);
  expect(await store.getState().reject('7', 'alasan panjang')).toBe(false);
  expect(await pending).toBe(true);
  expect(approve).toHaveBeenCalledWith('7');
  expect(reject).not.toHaveBeenCalled();
  expect(store.getState()).toMatchObject({ busy: false, error: null });
});

test('menolak event dengan alasan', async () => {
  reject.mockResolvedValueOnce({} as never);
  const store = createAdminApprovalStore();
  expect(await store.getState().reject('7', 'Izin venue kedaluwarsa')).toBe(true);
  expect(reject).toHaveBeenCalledWith('7', 'Izin venue kedaluwarsa');
});

test.each([
  [new ApiError('Validasi gagal', { errors: [{ field: 'reason', message: 'Alasan minimal 10 karakter' }] }), 'Alasan minimal 10 karakter'],
  [new Error('Berkas verifikasi event belum lengkap'), 'Berkas verifikasi event belum lengkap'],
  [null, 'Aksi gagal. Coba lagi.'],
])('menyimpan pesan gagal lalu bisa dihapus', async (error, message) => {
  approve.mockRejectedValueOnce(error);
  const store = createAdminApprovalStore();
  expect(await store.getState().approve('7')).toBe(false);
  expect(store.getState()).toMatchObject({ busy: false, error: message });
  store.getState().clearError();
  expect(store.getState().error).toBeNull();
});
