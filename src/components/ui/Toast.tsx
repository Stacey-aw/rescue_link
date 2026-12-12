import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { toast as sonnerToast } from 'sonner';
import { Toaster } from '@/components/ui/primitives/sonner';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastContextType {
  toast: (type: ToastType, message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const toast = useCallback((type: ToastType, message: string) => {
    sonnerToast[type](message);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <Toaster position="top-right" closeButton />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
