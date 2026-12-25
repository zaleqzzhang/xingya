import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  ariaLabel: string;
  hideClose?: boolean;
}

export function ModalShell({ open, onClose, children, className = '', ariaLabel, hideClose = false }: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-shell ${className}`} role="dialog" aria-modal="true" aria-label={ariaLabel}>
        {!hideClose && (
          <button type="button" className="modal-close-button" onClick={onClose} aria-label="关闭弹窗">
            <Icon name="x" size={20} />
          </button>
        )}
        {children}
      </section>
    </div>
  );
}
