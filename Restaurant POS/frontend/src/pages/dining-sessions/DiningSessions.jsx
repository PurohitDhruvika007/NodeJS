
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    FaPlus,
    FaUsers,
    FaChair,
    FaClock,
    FaSyncAlt,
    FaPhone,
    FaUser
} from "react-icons/fa";

import { fetchActiveSessions } from "../../redux/slices/diningSessionSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

import { USER_ROLES } from "../../utils/constants";

import "./DiningSessions.css";

function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getDuration(openedAt) {
    if (!openedAt) return "Not available";

    const startTime = new Date(openedAt).getTime();

    if (Number.isNaN(startTime)) {
        return "Not available";
    }

    const elapsedMinutes = Math.max(
        0,
        Math.floor((Date.now() - startTime) / 60000)
    );

    const hours = Math.floor(elapsedMinutes / 60);
    const minutes = elapsedMinutes % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }

    return `${minutes}m`;
}

function DiningSessions() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user } = useSelector((state) => state.auth);

    const {
        sessions,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.diningSessions);

    const [searchTerm, setSearchTerm] = useState("");

    const isManager = user?.role === USER_ROLES.MANAGER;

    const openSessionPath = isManager
        ? "/manager/dining-sessions/open"
        : "/employee/dining-sessions/open";

    const getSessionDetailsPath = (sessionId) =>
        isManager
            ? `/manager/dining-sessions/${sessionId}`
            : `/employee/dining-sessions/${sessionId}`;

    const handleSessionKeyDown = (event, sessionId) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            navigate(getSessionDetailsPath(sessionId));
        }
    };

    useEffect(() => {
        dispatch(fetchActiveSessions());
    }, [dispatch]);

    const filteredSessions = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        if (!search) return sessions;

        return sessions.filter((session) => {
            const tableNumber = session.table?.tableNumber || "";
            const tableName = session.table?.name || "";
            const customerName = session.customerName || "";
            const customerPhone = session.customerPhone || "";

            return (
                tableNumber.toLowerCase().includes(search) ||
                tableName.toLowerCase().includes(search) ||
                customerName.toLowerCase().includes(search) ||
                customerPhone.includes(search)
            );
        });
    }, [sessions, searchTerm]);

    const totalCustomers = useMemo(() => {
        return sessions.reduce(
            (total, session) => total + Number(session.customerCount || 0),
            0
        );
    }, [sessions]);

    const handleRefresh = () => {
        dispatch(fetchActiveSessions());
    };

    return (
        <div className="dining-sessions-page">
            <div className="dining-sessions-header">
                <div>
                    <span className="dining-sessions-eyebrow">
                        RESTAURANT OPERATIONS
                    </span>

                    <h1>Dining Sessions</h1>

                    <p>
                        Monitor currently seated customers and active tables.
                    </p>
                </div>

                <div className="dining-sessions-header-actions">
                    <button
                        type="button"
                        className="dining-sessions-refresh-btn"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        <FaSyncAlt className={isLoading ? "spinning" : ""} />
                        <span>Refresh</span>
                    </button>

                    <button
                        type="button"
                        className="dining-sessions-add-btn"
                        onClick={() => navigate(openSessionPath)}
                    >
                        <FaPlus />
                        <span>Start Session</span>
                    </button>
                </div>
            </div>

            <div className="dining-sessions-stats">
                <div className="dining-session-stat-card">
                    <div className="dining-session-stat-icon sessions-icon">
                        <FaChair />
                    </div>

                    <div>
                        <span>Active Sessions</span>
                        <h3>{sessions.length}</h3>
                    </div>
                </div>

                <div className="dining-session-stat-card">
                    <div className="dining-session-stat-icon customers-icon">
                        <FaUsers />
                    </div>

                    <div>
                        <span>Seated Customers</span>
                        <h3>{totalCustomers}</h3>
                    </div>
                </div>

                <div className="dining-session-stat-card">
                    <div className="dining-session-stat-icon tables-icon">
                        <FaClock />
                    </div>

                    <div>
                        <span>Currently Occupied Tables</span>
                        <h3>{sessions.length}</h3>
                    </div>
                </div>
            </div>

            <div className="dining-sessions-content">
                <div className="dining-sessions-toolbar">
                    <div>
                        <h2>Active Sessions</h2>
                        <p>
                            {filteredSessions.length} session
                            {filteredSessions.length !== 1 ? "s" : ""} found
                        </p>
                    </div>

                    <div className="dining-sessions-search">
                        <input
                            type="search"
                            placeholder="Search table or customer..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            aria-label="Search dining sessions"
                        />
                    </div>
                </div>

                {isLoading && sessions.length === 0 ? (
                    <Loader />
                ) : isError && sessions.length === 0 ? (
                    <div className="dining-sessions-error">
                        <h3>Unable to load dining sessions</h3>
                        <p>{message || "Please try again."}</p>

                        <button
                            type="button"
                            onClick={handleRefresh}
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredSessions.length === 0 ? (
                    searchTerm ? (
                        <EmptyState
                            title="No matching sessions"
                            message="Try another table number or customer name."
                        />
                    ) : (
                        <EmptyState
                            title="No active dining sessions"
                            message="There are currently no customers seated. Start a new dining session when a customer arrives."
                        />
                    )
                ) : (
                    <div className="dining-sessions-grid">
                        {filteredSessions.map((session) => (
                            <article
                                className="dining-session-card"
                                key={session._id}
                                role="link"
                                tabIndex={0}
                                aria-label={`View details for Table ${session.table?.tableNumber || "N/A"}`}
                                onClick={() =>
                                    navigate(getSessionDetailsPath(session._id))
                                }
                                onKeyDown={(event) =>
                                    handleSessionKeyDown(event, session._id)
                                }
                            >
                                <div className="dining-session-card-top">
                                    <div className="dining-session-table-info">
                                        <div className="dining-session-table-icon">
                                            <FaChair />
                                        </div>

                                        <div>
                                            <h3>
                                                Table {session.table?.tableNumber || "N/A"}
                                            </h3>

                                            <span>
                                                {session.table?.name || "Restaurant Table"}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="dining-session-status">
                                        Active
                                    </span>
                                </div>

                                <div className="dining-session-divider" />

                                <div className="dining-session-customer">
                                    <div className="dining-session-detail-icon">
                                        <FaUser />
                                    </div>

                                    <div>
                                        <span>Customer Name</span>
                                        <strong>
                                            {session.customerName || "Walk-in Customer"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="dining-session-details-grid">
                                    <div className="dining-session-detail">
                                        <FaUsers />
                                        <div>
                                            <span>Customers</span>
                                            <strong>
                                                {session.customerCount || 0}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="dining-session-detail">
                                        <FaClock />
                                        <div>
                                            <span>Duration</span>
                                            <strong>
                                                {getDuration(session.openedAt)}
                                            </strong>
                                        </div>
                                    </div>

                                    {session.customerPhone && (
                                        <div className="dining-session-detail">
                                            <FaPhone />
                                            <div>
                                                <span>Phone</span>
                                                <strong>
                                                    {session.customerPhone}
                                                </strong>
                                            </div>
                                        </div>
                                    )}

                                    <div className="dining-session-detail">
                                        <FaChair />
                                        <div>
                                            <span>Table Capacity</span>
                                            <strong>
                                                {session.table?.capacity || "N/A"}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className="dining-session-footer">
                                    <div>
                                        <span>Session opened</span>
                                        <strong>
                                            {formatDate(session.openedAt)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Opened by</span>
                                        <strong>
                                            {session.openedBy?.name || "Staff"}
                                        </strong>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default DiningSessions;
