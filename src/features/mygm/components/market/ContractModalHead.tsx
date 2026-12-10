import { useState } from "react";
import { UserRound, X } from "lucide-react";

import "./ContractModal.scss";

interface ContractModalHeadProps {
  headingId: string;
  action: string;
  wrestlerName: string;
  wrestlerImage?: string | null;
  closeLabel: string;
  isBusy: boolean;
  onClose: () => void;
}

// Header shared by the sign, extend and release dialogs: the wrestler under the show-colour
// texture, like the profile spotlight (STYLE-GUIDE §9).
export default function ContractModalHead({
  headingId,
  action,
  wrestlerName,
  wrestlerImage = null,
  closeLabel,
  isBusy,
  onClose,
}: ContractModalHeadProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <header className="contract-modal__head">
      <span className="contract-modal__handle" aria-hidden="true" />
      <span className="contract-modal__photo" aria-hidden="true">
        {/* No decoding="async": Chrome may skip painting images inserted into an open dialog */}
        {wrestlerImage && wrestlerImage !== failedUrl ? (
          <img
            src={wrestlerImage}
            alt=""
            onError={() => setFailedUrl(wrestlerImage)}
          />
        ) : (
          <UserRound size={56} strokeWidth={1.4} />
        )}
      </span>
      <h2 id={headingId}>
        <span>{action}</span> {wrestlerName}
      </h2>
      <button
        className="contract-modal__close"
        type="button"
        aria-label={closeLabel}
        disabled={isBusy}
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </header>
  );
}
