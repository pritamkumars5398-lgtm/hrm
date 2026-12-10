import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useSuperAdminAuthStore, type PlatformRole } from './superAdminAuthStore';

interface SuperAdminProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: PlatformRole[];
}

export default function SuperAdminProtectedRoute({
  children,
  allowedRoles,
}: SuperAdminProtectedRouteProps) {
  const location = useLocation();
  const { user, isAuthenticated, checkAuth } = useSuperAdminAuthStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;
    checkAuth()
      .catch(() => {})
      .finally(() => {
        if (mounted) setChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, [checkAuth]);

  if (checking && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm font-medium text-ink/70">Verifying platform credentials...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/superadmin/login" state={{ from: location }} replace />;
  }

  // Check role authorization
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user.role === 'owner' ? 'platform_owner' : user.role;
    const isOwner = userRole === 'platform_owner';
    const isAllowed = isOwner || allowedRoles.includes(userRole);

    if (!isAllowed) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7] px-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-hairline shadow-sm p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-100">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="font-display font-bold text-xl text-ink">Access Restricted</h2>
            <p className="text-sm text-ink/65 mt-2">
              Your staff role (<span className="font-semibold capitalize">{user.role}</span>) does not have access to this section.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                to={user.role === 'support' ? '/superadmin/support' : user.role === 'billing' ? '/superadmin/subscriptions' : '/superadmin'}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white font-medium text-sm shadow-sm hover:opacity-95 transition-opacity"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to your workspace
              </Link>
            </div>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}
