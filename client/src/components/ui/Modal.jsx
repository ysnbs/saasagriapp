import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';
import { usePresence } from '../../lib/motion.js';

/**
 * Native <dialog> modal: focus trap, Escape and inert background come from the platform.
 * Bottom sheet on phones, centred card from md up (see .modal in index.css).
 * Compose with <ModalBody> and <ModalFooter>.
 */
export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const { t } = useTranslation();
  // Content stays rendered while the closing animation plays (see dialog.modal in index.css).
  const present = usePresence(open, 220);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {present ? (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-furrow px-5 py-3">
            <h2 id={titleId} className="text-xl font-semibold text-soil">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="press -me-2 inline-flex size-11 items-center justify-center rounded-control text-bark hover:bg-trough cursor-pointer"
              aria-label={t('common.close')}
            >
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

export function ModalBody({ children }) {
  return <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>;
}

export function ModalFooter({ children }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-furrow bg-fleece px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
      {children}
    </div>
  );
}
