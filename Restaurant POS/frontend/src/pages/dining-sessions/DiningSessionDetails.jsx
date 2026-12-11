
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
    FaArrowLeft,
    FaChair,
    FaUsers,
    FaUser,
    FaPhone,
    FaClock,
    FaCalendarAlt,
    FaCheckCircle,
    FaTimesCircle,
    FaLock
} from "react-icons/fa";

import {
    fetchSessionById,
    closeSession
} from "../../redux/slices/diningSessionSlice";

import Loader from "../../components/common/Loader";

import "./DiningSessionDetails.css";

function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getDuration(openedAt, closedAt) {
    if (!openedAt) return "Not available";

    const start = new Date(openedAt).getTime();
    const end = closedAt ? new Date(closedAt).getTime() : Date.now();

    if (Number.isNaN(start) || Number.isNaN(end)) {
        return "Not available";
    }

    const totalMinutes = Math.max(0, Math.floor((end - start) / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours > 0
        ? `${hours} hr ${minutes} min`
        : `${minutes} min`;
}

function DiningSessionDetails() {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { selectedSession, isLoading } = useSelector(
        (state) => state.diningSessions
    );

    const [requestError, setRequestError] = useState({
        sessionId: null,
        message: ""
    });

    const [closeError, setCloseError] = useState("");
    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        let isMounted = true;

        dispatch(fetchSessionById(id))
            .unwrap()
            .catch((error) => {
                if (isMounted) {
                    setRequestError({
                        sessionId: id,
                        message:
                            error || "Unable to load dining session details."
                    });
                }
            });

        return () => {
            isMounted = false;
        };
    }, [dispatch, id]);

    const session =
        selectedSession?._id === id ? selectedSession : null;

    const pageError =
        requestError.sessionId === id ? requestError.message : "";

    const isActive = session?.status === "Active";

    const handleBack = () => {
        navigate(-1);
    };

    const handleCloseSession = async () => {
        if (!session?._id || !isActive) return;

        setIsClosing(true);
        setCloseError("");

        try {
            await dispatch(closeSession(session._id)).unwrap();

            navigate(
                window.location.pathname.startsWith("/manager")
                    ? "/manager/dining-sessions"
                    : "/employee/dining-sessions"
            );
        } catch (error) {
            setCloseError(
                error ||
                "Unable to close this session. Please check its orders and payments."
            );

            setShowCloseConfirmation(false);
        } finally {
            setIsClosing(false);
        }
    };

    if (isLoading && !session && !pageError) {
        return <Loader />;
    }

    if (pageError || !session) {
        return (
            <div className="session-details-page">
                <button
                    type="button"
                    className="session-details-back"
                    onClick={handleBack}
                >
                    <FaArrowLeft />
                    Back
                </button>

                <div className="session-details-error">
                    <FaTimesCircle />
                    <h2>Unable to Load Session</h2>
                    <p>
                        {pageError || "Dining session details were not found."}
                    </p>

                    <button type="button" onClick={handleBack}>
                        Return to Sessions
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="session-details-page">
            <div className="session-details-header">
                <div>
                    <button
                        type="button"
                        className="session-details-back"
                        onClick={handleBack}
                    >
                        <FaArrowLeft />
                        Back to Dining Sessions
                    </button>

                    <div className="session-details-title-row">
                        <div>
                            <h1>Dining Session Details</h1>
                            <p>
                                View customer, table and session information.
                            </p>
                        </div>

                        <span
                            className={`session-details-status ${isActive ? "active" : "closed"
                                }`}
                        >
                            {isActive ? <FaCheckCircle /> : <FaTimesCircle />}
                            {session.status}
                        </span>
                    </div>
                </div>
            </div>

            {closeError && (
                <div className="session-details-alert">
                    <FaTimesCircle />
                    <span>{closeError}</span>
                </div>
            )}

            <div className="session-details-grid">
                <div className="session-details-card">
                    <div className="session-details-card-heading">
                        <div className="session-details-icon">
                            <FaChair />
                        </div>
                        <h2>Table Information</h2>
                    </div>

                    <div className="session-details-main-value">
                        Table {session.table?.tableNumber || "N/A"}
                    </div>

                    <div className="session-details-info-row">
                        <span>Table Name</span>
                        <strong>{session.table?.name || "Not specified"}</strong>
                    </div>

                    <div className="session-details-info-row">
                        <span>Section</span>
                        <strong>{session.table?.section || "Not specified"}</strong>
                    </div>

                    <div className="session-details-info-row">
                        <span>Capacity</span>
                        <strong>
                            {session.table?.capacity ?? "N/A"} seats
                        </strong>
                    </div>

                    <div className="session-details-info-row">
                        <span>Table Status</span>
                        <strong>{session.table?.status || "N/A"}</strong>
                    </div>
                </div>

                <div className="session-details-card">
                    <div className="session-details-card-heading">
                        <div className="session-details-icon">
                            <FaUsers />
                        </div>
                        <h2>Customer Information</h2>
                    </div>

                    <div className="session-details-main-value">
                        {session.customerCount} Customers
                    </div>

                    <div className="session-details-info-row">
                        <span>
                            <FaUser /> Customer Name
                        </span>
                        <strong>
                            {session.customerName || "Walk-in Customer"}
                        </strong>
                    </div>

                    <div className="session-details-info-row">
                        <span>
                            <FaPhone /> Phone Number
                        </span>
                        <strong>
                            {session.customerPhone || "Not provided"}
                        </strong>
                    </div>
                </div>

                <div className="session-details-card">
                    <div className="session-details-card-heading">
                        <div className="session-details-icon">
                            <FaClock />
                        </div>
                        <h2>Session Timing</h2>
                    </div>

                    <div className="session-details-main-value">
                        {getDuration(session.openedAt, session.closedAt)}
                    </div>

                    <div className="session-details-info-row">
                        <span>
                            <FaCalendarAlt /> Opened At
                        </span>
                        <strong>{formatDate(session.openedAt)}</strong>
                    </div>

                    <div className="session-details-info-row">
                        <span>
                            <FaCalendarAlt /> Closed At
                        </span>
                        <strong>
                            {session.closedAt
                                ? formatDate(session.closedAt)
                                : "Not closed yet"}
                        </strong>
                    </div>
                </div>

                <div className="session-details-card">
                    <div className="session-details-card-heading">
                        <div className="session-details-icon">
                            <FaUser />
                        </div>
                        <h2>Staff Information</h2>
                    </div>

                    <div className="session-details-main-value">
                        {session.openedBy?.name || "Unknown"}
                    </div>

                    <div className="session-details-info-row">
                        <span>Staff Email</span>
                        <strong>
                            {session.openedBy?.email || "Not available"}
                        </strong>
                    </div>
                </div>
            </div>

            {isActive && (
                <div className="session-details-close-card">
                    <div>
                        <h2>Close Dining Session</h2>
                        <p>
                            All active orders must be completed and fully paid
                            before this session can be closed.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="session-details-close-btn"
                        onClick={() => {
                            setCloseError("");
                            setShowCloseConfirmation(true);
                        }}
                        disabled={isClosing}
                    >
                        <FaLock />
                        Close Session
                    </button>
                </div>
            )}

            {showCloseConfirmation && (
                <div className="session-details-modal-overlay">
                    <div
                        className="session-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="close-session-title"
                    >
                        <div className="session-details-modal-icon">
                            <FaLock />
                        </div>

                        <h2 id="close-session-title">
                            Close Dining Session?
                        </h2>

                        <p>
                            Are you sure you want to close this session?
                            The table will be released if all orders are
                            completed and paid.
                        </p>

                        <div className="session-details-modal-actions">
                            <button
                                type="button"
                                className="session-details-modal-cancel"
                                onClick={() => setShowCloseConfirmation(false)}
                                disabled={isClosing}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="session-details-modal-confirm"
                                onClick={handleCloseSession}
                                disabled={isClosing}
                            >
                                {isClosing ? "Closing..." : "Confirm Close"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DiningSessionDetails;
