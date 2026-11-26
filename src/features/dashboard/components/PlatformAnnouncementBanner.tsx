import { useEffect, useState } from 'react';
import { Info, AlertTriangle, Sparkles, AlertCircle, X } from 'lucide-react';
import { apiClient } from '@/services/apiClient';

export type ActiveAnnouncement = {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'maintenance' | 'new_feature' | 'warning';
  delivery: string;
  publishedAt?: string;
};

const SEVERITY_CONFIG = {
  new_feature: {
    bg: 'bg-emerald-50/90 border-emerald-200 text-emerald-900',
    iconBg: 'bg-emerald-100 text-emerald-700',
    badge: 'bg-emerald-100 text-emerald-800',
    label: 'NEW FEATURE',
    Icon: Sparkles,
  },
  maintenance: {
    bg: 'bg-amber-50/90 border-amber-200 text-amber-900',
    iconBg: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-100 text-amber-800',
    label: 'MAINTENANCE',
    Icon: AlertTriangle,
  },
  warning: {
    bg: 'bg-rose-50/90 border-rose-200 text-rose-900',
    iconBg: 'bg-rose-100 text-rose-700',
    badge: 'bg-rose-100 text-rose-800',
    label: 'ALERT',
    Icon: AlertCircle,
  },
  info: {
    bg: 'bg-sky-50/90 border-sky-200 text-sky-900',
    iconBg: 'bg-sky-100 text-sky-700',
    badge: 'bg-sky-100 text-sky-800',
    label: 'ANNOUNCEMENT',
    Icon: Info,
  },
};

export default function PlatformAnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<ActiveAnnouncement[]>([]);

  useEffect(() => {
    apiClient
      .get<ActiveAnnouncement[]>('/announcements/active')
      .then(({ data }) => {
        if (!Array.isArray(data)) return;
        const dismissed: string[] = JSON.parse(
          localStorage.getItem('dismissed_platform_announcements') || '[]',
        );
        const filtered = data.filter((a) => !dismissed.includes(a.id));
        setAnnouncements(filtered);
      })
      .catch(() => setAnnouncements([]));
  }, []);

  const handleDismiss = (id: string) => {
    const dismissed: string[] = JSON.parse(
      localStorage.getItem('dismissed_platform_announcements') || '[]',
    );
    if (!dismissed.includes(id)) {
      dismissed.push(id);
      localStorage.setItem('dismissed_platform_announcements', JSON.stringify(dismissed));
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  if (announcements.length === 0) return null;

  return (
    <div className="mb-4 space-y-2">
      {announcements.map((a) => {
        const config = SEVERITY_CONFIG[a.severity] || SEVERITY_CONFIG.info;
        const Icon = config.Icon;

        return (
          <div
            key={a.id}
            className={`rounded-xl border p-3.5 shadow-xs flex items-start justify-between gap-3 ${config.bg}`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg mt-0.5 ${config.iconBg}`}>
                <Icon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${config.badge}`}>
                    {config.label}
                  </span>
                  <h4 className="text-[13px] font-bold leading-tight">{a.title}</h4>
                </div>
                <p className="mt-1 text-[12px] opacity-90 leading-relaxed whitespace-pre-line">{a.body}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDismiss(a.id)}
              title="Dismiss announcement"
              className="p-1.5 opacity-60 hover:opacity-100 rounded-md transition-opacity cursor-pointer shrink-0"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

