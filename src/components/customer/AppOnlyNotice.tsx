import { Smartphone } from 'lucide-react';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import CustomerLayout from '@/components/customer/CustomerLayout';
import AppButtons from '@/components/landing/AppButtons';

/** Tiket dan pesanan hanya ada di aplikasi mobile; web tidak menyimpan pembelian. */
export default function AppOnlyNotice({ title, description }: { title: string; description: string }) {
  return (
    <ProtectedRoute roles={['customer', 'organizer', 'admin']}>
      <CustomerLayout>
        <section className="mx-auto flex max-w-xl flex-col items-center px-5 py-20 text-center">
          <Smartphone aria-hidden="true" strokeWidth={1.5} className="size-8 text-tangerine" />
          <h1 className="mt-4 font-display text-3xl font-extrabold">{title}</h1>
          <p className="mt-3 text-sm text-mute">{description}</p>
          <div className="mt-8"><AppButtons /></div>
        </section>
      </CustomerLayout>
    </ProtectedRoute>
  );
}
