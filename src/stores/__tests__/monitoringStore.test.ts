import { act } from '@testing-library/react';
import defaultUseMonitoringStore, { useMonitoringStore } from '../monitoringStore';
import monitoringService from '@/services/monitoringService';

jest.mock('@/services/monitoringService', () => ({
  __esModule: true,
  default: {
    concerts: [], artists: [], orders: [], payments: [], users: [],
    fetchUsersFromApi: jest.fn(),
    fetchEventsFromApi: jest.fn(),
    fetchTransactionLogsFromApi: jest.fn(),
    updateUserStatusApi: jest.fn(),
  },
}));

const service = jest.mocked(monitoringService);

describe('useMonitoringStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(service, { users: [], orders: [] });
    for (const fn of ['fetchUsersFromApi', 'fetchEventsFromApi', 'fetchTransactionLogsFromApi', 'updateUserStatusApi'] as const) {
      service[fn].mockResolvedValue(undefined);
    }
    useMonitoringStore.setState({ users: [], orders: [], loadError: null, searchQuery: '' });
  });

  it('mengekspor hook default dan bernama yang sama, mulai tanpa data', () => {
    expect(defaultUseMonitoringStore).toBe(useMonitoringStore);
    const state = useMonitoringStore.getState();
    expect(state.users).toEqual([]);
  });

  it('menyimpan kata kunci pencarian', () => {
    act(() => useMonitoringStore.getState().setSearchQuery('budi'));
    expect(useMonitoringStore.getState().searchQuery).toBe('budi');
  });

  it('fetchAdminData memuat semua bagian lalu menyalin data service', async () => {
    service.fetchTransactionLogsFromApi.mockImplementation(async () => {
      service.orders = [{ id: 'ORD-1' }];
    });
    await act(() => useMonitoringStore.getState().fetchAdminData());

    const state = useMonitoringStore.getState();
    expect(service.fetchUsersFromApi).toHaveBeenCalled();
    expect(service.fetchEventsFromApi).toHaveBeenCalled();
    expect(state.orders).toEqual([{ id: 'ORD-1' }]);
    expect(state.loadError).toBeNull();
  });

  it('fetchAdminData tetap menampilkan bagian yang berhasil dan mencatat error', async () => {
    service.fetchUsersFromApi.mockRejectedValueOnce(new Error('Server mati'));
    service.fetchTransactionLogsFromApi.mockImplementation(async () => { service.orders = [{ id: 'ORD-1' }]; });

    await expect(useMonitoringStore.getState().fetchAdminData()).rejects.toThrow('Server mati');
    expect(useMonitoringStore.getState().orders).toEqual([{ id: 'ORD-1' }]);
    expect(useMonitoringStore.getState().loadError).toBe('Server mati');

    await act(() => useMonitoringStore.getState().fetchUserData());
    expect(useMonitoringStore.getState().loadError).toBeNull();
  });

  it('fetchUserData memakai pesan bawaan untuk error non-Error', async () => {
    service.fetchUsersFromApi.mockRejectedValue('x');
    await expect(useMonitoringStore.getState().fetchUserData({ role: 'Admin' })).rejects.toBe('x');
    expect(service.fetchUsersFromApi).toHaveBeenCalledWith({ role: 'Admin' });
    expect(useMonitoringStore.getState().loadError).toBe('Data gagal dimuat');
  });

  it('updateUserStatus menyalin data setelah berhasil', async () => {
    service.updateUserStatusApi.mockImplementation(async () => { service.users = [{ id: '7', status: 'Nonaktif' }]; });
    await act(() => useMonitoringStore.getState().updateUserStatus('7', false));
    expect(service.updateUserStatusApi).toHaveBeenCalledWith('7', false);
    expect(useMonitoringStore.getState().users).toEqual([{ id: '7', status: 'Nonaktif' }]);
  });

  it('updateUserStatus meneruskan error dari backend', async () => {
    service.updateUserStatusApi.mockRejectedValue(new Error('Admin tidak dapat menonaktifkan akunnya sendiri'));
    await expect(useMonitoringStore.getState().updateUserStatus('7', false)).rejects.toThrow('Admin tidak dapat menonaktifkan akunnya sendiri');
  });
});
