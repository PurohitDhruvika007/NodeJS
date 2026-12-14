
import "./StatusBadge.css";

const statusClasses = {
    active: "status-active",
    inactive: "status-inactive",

    pending: "status-pending",
    preparing: "status-preparing",
    ready: "status-ready",
    completed: "status-completed",
    cancelled: "status-cancelled",

    paid: "status-paid",
    unpaid: "status-unpaid",
    "partially paid": "status-partially-paid",
    refunded: "status-refunded",
    success: "status-paid",
    failed: "status-cancelled",

    processing: "status-processing",
    confirmed: "status-confirmed",
    rejected: "status-rejected",

    available: "status-available",
    occupied: "status-occupied",
    reserved: "status-reserved",
    fulfilled: "status-completed",
    cleaning: "status-cleaning",
    waiting: "status-waiting",
    called: "status-confirmed"
};

function StatusBadge({ status = "Pending" }) {
    const normalizedStatus = String(status).trim().toLowerCase();

    const className =
        statusClasses[normalizedStatus] || "status-default";

    return (
        <span className={`status-badge ${className}`}>
            {status}
        </span>
    );
}

export default StatusBadge;
