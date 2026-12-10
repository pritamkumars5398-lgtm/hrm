import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import SuperAdminCommandPalette from './SuperAdminCommandPalette';
import { ToastProvider } from '../components/shared/Toast';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class SuperAdminErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('SuperAdmin page error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-rose-900 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <span className="flex size-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700 font-bold">⚠️</span>
            <span>Unable to render page content</span>
          </div>
          <p className="text-xs text-rose-700 font-mono bg-white/80 p-3 rounded-xl border border-rose-200">
            {this.state.error?.message || 'An unexpected error occurred while loading this section.'}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            className="px-3.5 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 transition-colors cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function SuperAdminLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Global Keyboard listener for ⌘K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F8F9F7] text-[#14201C] flex flex-col font-sans antialiased">
        <div className="flex-1 flex overflow-hidden">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block shrink-0">
            <SuperAdminSidebar />
          </div>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileSidebarOpen && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMobileSidebarOpen(false)}
                  className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                />

                {/* Slide-out Sidebar */}
                <motion.div
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 240 }}
                  className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl"
                >
                  <SuperAdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Main Body */}
          <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
            <SuperAdminTopbar
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />

            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
              <SuperAdminErrorBoundary>
                <Outlet />
              </SuperAdminErrorBoundary>
            </main>
          </div>
        </div>

        {/* Global Command Palette */}
        <SuperAdminCommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
      </div>
    </ToastProvider>
  );
}

