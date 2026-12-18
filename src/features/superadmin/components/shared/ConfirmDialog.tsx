import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, X, Check } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  confirmKeyword?: string;
  isLoading?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  confirmKeyword,
  isLoading = false,
}: ConfirmDialogProps) {
  const [typedKeyword, setTypedKeyword] = useState('');

  if (!isOpen) return null;

  const requiresKeyword = Boolean(confirmKeyword && confirmKeyword.trim().length > 0);
  const keywordMatches = !requiresKeyword || typedKeyword.trim().toLowerCase() === confirmKeyword?.trim().toLowerCase();

  const handleConfirm = () => {
    if (!keywordMatches || isLoading) return;
    onConfirm();
    setTypedKeyword('');
  };

  const handleClose = () => {
    setTypedKeyword('');
    onClose();
  };

  const variantStyles = {
    danger: {
      icon: AlertTriangle,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
      buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white',
    },
    warning: {
      icon: AlertCircle,
      iconBg: 'bg-amber-50 text-amber-700 border-amber-100',
      buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
    },
    primary: {
      icon: AlertCircle,
      iconBg: 'bg-emerald-50 text-pine border-emerald-100',
      buttonBg: 'bg-pine hover:bg-pine-deep text-white',
    },
  }[variant];

  const Icon = variantStyles.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-md bg-white rounded-2xl border border-hairline shadow-2xl p-6 overflow-hidden"
        >
          <div className="flex items-start justify-between gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${variantStyles.iconBg}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="text-muted hover:text-ink p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4">
            <h3 className="font-display text-xl font-bold text-ink">
              {title}
            </h3>
            <p className="text-sm text-muted mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>

          {requiresKeyword && (
            <div className="mt-5 p-3.5 rounded-xl bg-paper border border-hairline">
              <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                Type <span className="font-mono text-rose-600 bg-rose-50 px-1 py-0.5 rounded border border-rose-200">{confirmKeyword}</span> to confirm:
              </label>
              <input
                type="text"
                value={typedKeyword}
                onChange={(e) => setTypedKeyword(e.target.value)}
                placeholder={`Type "${confirmKeyword}"`}
                disabled={isLoading}
                className="w-full h-10 px-3 rounded-lg border border-hairline bg-white text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
              />
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-medium text-ink hover:bg-paper transition-colors cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!keywordMatches || isLoading}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-40 cursor-pointer flex items-center gap-2 ${variantStyles.buttonBg}`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{confirmLabel}</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

