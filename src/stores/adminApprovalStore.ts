import { createStore } from 'zustand/vanilla';
import { fieldErrorsFrom } from '@/lib/api';
import { approveAdminEvent, rejectAdminEvent } from '@/services/dashboardService';

/** Aksi review admin: setujui atau tolak satu event, satu per satu. */
export function createAdminApprovalStore() {
  return createStore<{
    busy: boolean;
    error: string | null;
    approve: (eventId: string) => Promise<boolean>;
    reject: (eventId: string, reason: string) => Promise<boolean>;
    clearError: () => void;
  }>((set, get) => {
    const run = async (work: () => Promise<unknown>) => {
      if (get().busy) return false;
      set({ busy: true, error: null });
      try {
        await work();
        return true;
      } catch (error) {
        set({ error: fieldErrorsFrom(error).reason || (error instanceof Error ? error.message : 'Aksi gagal. Coba lagi.') });
        return false;
      } finally {
        set({ busy: false });
      }
    };

    return {
      busy: false,
      error: null,
      approve: (eventId) => run(() => approveAdminEvent(eventId)),
      reject: (eventId, reason) => run(() => rejectAdminEvent(eventId, reason)),
      clearError: () => set({ error: null }),
    };
  });
}
