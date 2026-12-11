
import { FaInbox } from "react-icons/fa";

import "./EmptyState.css";

function EmptyState({
    title = "No data found",
    message = "There is nothing to display right now.",
    actionLabel,
    onAction,
    icon
}) {
    const Icon = icon || FaInbox;

    return (
        <div className="empty-state">
            <div className="empty-state-icon">
                <Icon />
            </div>

            <h3>{title}</h3>

            <p>{message}</p>

            {actionLabel && onAction && (
                <button
                    type="button"
                    className="empty-state-action"
                    onClick={onAction}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}

export default EmptyState;
