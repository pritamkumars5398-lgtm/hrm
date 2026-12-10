import React from 'react';
import { useLocation } from 'react-router-dom';
import { Layers, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import EmptyState from '../components/shared/EmptyState';

export interface PlaceholderPageProps {
  eyebrow?: string;
  title: string;
  partNumber?: number;
  description?: string;
}

export default function PlaceholderPage({
  eyebrow,
  title,
  partNumber,
  description = 'This section is built in a later part.',
}: PlaceholderPageProps) {
  const { pathname } = useLocation();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow || 'PLATFORM MODULE'}
        title={title}
        breadcrumbs={[
          { label: 'Platform Console', href: '/superadmin' },
          { label: title },
        ]}
      />

      <EmptyState
        icon={Layers}
        title={title}
        description={`${description} Route: ${pathname}. All layout navigation, command palette links, and role guards are fully functional.`}
        action={{
          label: 'View Component Gallery',
          href: '/superadmin/_components',
        }}
        secondaryAction={{
          label: 'Return to Dashboard',
          onClick: () => {
            window.location.href = '/superadmin';
          },
        }}
      />
    </div>
  );
}

