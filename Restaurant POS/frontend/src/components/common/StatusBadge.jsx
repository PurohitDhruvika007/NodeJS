
import "./StatusBadge.css";

function StatusBadge({ status = "Pending" }) {
    const normalizedStatus = String(status).trim().toLowerCase();

    const statusClass = {
        active: "status-active",
        inactive: "status-inactive",
        pending: "status-pending",
        completed: "status-completed",
        paid: "status-paid",
        unpaid: "status-unpaid",
        cancelled: "status-cancelled",
        processing: "status-processing",
        confirmed: "status-confirmed",
        available: "status-available",
        occupied: "status-occupied",
        waiting: "status-waiting",
        rejected: "status-rejected"
    };

    const className = statusClass[normalizedStatus] || "status-default";

    return (
        <span className={`status-badge ${className}`}>
            {status}
        </span>
    );
}

export default StatusBadge;
