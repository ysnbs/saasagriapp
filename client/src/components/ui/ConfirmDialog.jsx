import { useTranslation } from 'react-i18next';
import { Modal, ModalBody, ModalFooter } from './Modal.jsx';
import { Button } from './Button.jsx';

export function ConfirmDialog({ open, title, body, confirmLabel, busy, onConfirm, onClose }) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title}>
      <ModalBody>
        <p className="text-bark">{body}</p>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {t('common.cancel')}
        </Button>
        <Button variant="danger" onClick={onConfirm} busy={busy}>
          {confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
