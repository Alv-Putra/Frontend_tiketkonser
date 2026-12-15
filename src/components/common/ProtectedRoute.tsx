'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuthStore from '@/stores/authStore';
import { ROLES } from '@/lib/constants';
import { getAuthScope } from '@/lib/storage';

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: string[];
  redirectTo?: string;
  fallback?: React.ReactNode;
  /** false: arahkan ke halaman login tanpa query ?redirect=. */
  rememberPath?: boolean;
}

export default function ProtectedRoute({
  children,
  roles = [ROLES.CUSTOMER],
  redirectTo = '/auth/login',
  fallback = null,
  rememberPath = true,
}: ProtectedRouteProps) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const hydratedScope = useAuthStore((state) => state.hydratedScope);
  const hydrate = useAuthStore((state) => state.hydrate);
  const scopeMismatch = hydratedScope !== null && hydratedScope !== undefined && hydratedScope !== getAuthScope();

  useEffect(() => {
    if (!isHydrated || scopeMismatch) {
      hydrate();
      return;
    }
    if (!user) {
      if (!rememberPath) {
        router.replace(redirectTo);
        return;
      }
      const currentPath =
        typeof window !== 'undefined'
          ? `${window.location.pathname}${window.location.search}`
          : '/';
      router.replace(`${redirectTo}?redirect=${encodeURIComponent(currentPath)}`);
      return;
    }
    if (roles.length && !roles.includes(user.role)) {
      if (roles.includes(ROLES.ADMIN)) {
        router.replace(`${redirectTo}?error=unauthorized`);
      } else {
        router.replace('/');
      }
    }
  }, [user, isHydrated, scopeMismatch, roles, redirectTo, rememberPath, router, hydrate]);

  if (!isHydrated || scopeMismatch || !user) {
    return <>{fallback}</>;
  }

  if (roles.length && !roles.includes(user.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
