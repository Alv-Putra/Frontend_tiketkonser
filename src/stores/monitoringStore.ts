import { create } from 'zustand';
import monitoringService from '@/services/monitoringService';
import type { ApiRecord, Artist, Concert, MonitoringOrder, MonitoringUser, Payment } from '@/types';

export interface MonitoringState {
  searchQuery: string;
  concerts: Concert[];
  artists: Artist[];
  orders: MonitoringOrder[];
  payments: Payment[];
  users: MonitoringUser[];
  /** Pesan gagal muat terakhir; null bila pemuatan terakhir berhasil. */
  loadError: string | null;
  setSearchQuery: (query: string) => void;
  fetchAdminData: () => Promise<void>;
  fetchUserData: (filters?: ApiRecord) => Promise<void>;
  updateUserStatus: (userId: string | number, isActive: boolean) => Promise<void>;
}

const snapshot = () => ({
  concerts: [...monitoringService.concerts],
  artists: [...monitoringService.artists],
  orders: [...monitoringService.orders],
  payments: [...monitoringService.payments],
  users: [...monitoringService.users],
});

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Data gagal dimuat');

export const useMonitoringStore = create<MonitoringState>()((set) => {
  // Sukses atau gagal, tampilkan isi service apa adanya; error tetap diteruskan ke halaman.
  const load = async (work: Promise<unknown>) => {
    try {
      await work;
      set({ ...snapshot(), loadError: null });
    } catch (error) {
      set({ ...snapshot(), loadError: errorMessage(error) });
      throw error;
    }
  };

  return {
    searchQuery: '',
    ...snapshot(),
    loadError: null,

    setSearchQuery: (searchQuery) => set({ searchQuery }),

    // allSettled: bagian yang berhasil tetap tampil walau bagian lain gagal.
    fetchAdminData: () => load(Promise.allSettled([
      monitoringService.fetchUsersFromApi(),
      monitoringService.fetchEventsFromApi(),
      monitoringService.fetchTransactionLogsFromApi(),
    ]).then((results) => {
      const failed = results.find((result) => result.status === 'rejected');
      if (failed) throw failed.reason;
    })),

    fetchUserData: (filters) => load(monitoringService.fetchUsersFromApi(filters)),

    updateUserStatus: async (userId, isActive) => {
      await monitoringService.updateUserStatusApi(userId, isActive);
      set(snapshot());
    },
  };
});

export default useMonitoringStore;
