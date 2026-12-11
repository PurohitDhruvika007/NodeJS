
import { FaExclamationTriangle } from "react-icons/fa";

import "./ConfirmDialog.css";

function ConfirmDialog({
    isOpen,
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmText = "Confirm",
    cancelText = "Cancel",
    onConfirm,
    onCancel,
    isLoading = false,
    variant = "danger"
}) {
    if (!isOpen) {
        return null;
    }

    const handleBackdropClick = (event) => {
        if (event.target === event.currentTarget && !isLoading) {
            onCancel();
        }
    };

    return (
        <div
            className="confirm-dialog-overlay"
            onMouseDown={handleBackdropClick}
        >
            <div
                className="confirm-dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
            >
                <div className={`confirm-dialog-icon ${variant}`}>
                    <FaExclamationTriangle />
                </div>

                <h3 id="confirm-dialog-title">{title}</h3>

                <p id="confirm-dialog-message">{message}</p>

                <div className="confirm-dialog-actions">
                    <button
                        type="button"
                        className="confirm-dialog-cancel"
                        onClick={onCancel}
                        disabled={isLoading}
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        className={`confirm-dialog-confirm ${variant}`}
                        onClick={onConfirm}
                        disabled={isLoading}
                    >
                        {isLoading ? "Please wait..." : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmDialog;
