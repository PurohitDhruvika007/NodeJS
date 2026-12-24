
import { useCallback, useEffect, useRef, useState } from "react";

import {
    FaBullhorn,
    FaTimes,
    FaImage,
    FaVideo,
    FaCalendarAlt,
    FaEye
} from "react-icons/fa";

import Loader from "../../components/common/Loader";
import advertisementService from "../../services/advertisementService";

import "./Advertisements.css";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again.";

const formatDate = (date) => {
    if (!date) return "No date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "No date";

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

function Advertisements() {
    const [advertisements, setAdvertisements] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);

    const loadAdvertisements = useCallback(async () => {
        const currentRequestId = ++requestIdRef.current;

        try {
            setError("");

            const response =
                await advertisementService.getAdvertisements();

            if (currentRequestId === requestIdRef.current) {
                setAdvertisements(response.advertisements || []);
            }
        } catch (requestError) {
            if (currentRequestId === requestIdRef.current) {
                setError(getErrorMessage(requestError));
            }
        } finally {
            if (currentRequestId === requestIdRef.current) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadAdvertisements();
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
            requestIdRef.current += 1;
        };
    }, [loadAdvertisements]);

    const activeCount = advertisements.filter(
        (item) => item.isActive
    ).length;

    const inactiveCount = advertisements.length - activeCount;

    if (isLoading && advertisements.length === 0) {
        return <Loader />;
    }

    return (
        <div className="advertisements-page">

            {/* Page Header */}
            <div className="advertisements-page-header">
                <div>
                    <h1>Advertisements</h1>
                    <p>
                        View promotional images and videos displayed
                        on the public ordering screen.
                    </p>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="advertisements-alert error">
                    {error}
                </div>
            )}

            {/* View Only Information */}
            <div className="advertisements-alert">
                <FaEye />
                <span>
                    This section is view-only. Advertisement management
                    is handled by the Super Admin.
                </span>
            </div>

            {/* Statistics */}
            <div className="advertisements-stats">

                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon total">
                        <FaBullhorn />
                    </div>

                    <div>
                        <span>Total Advertisements</span>
                        <strong>{advertisements.length}</strong>
                    </div>
                </div>

                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon active">
                        <FaEye />
                    </div>

                    <div>
                        <span>Active Advertisements</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>

                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon inactive">
                        <FaTimes />
                    </div>

                    <div>
                        <span>Inactive Advertisements</span>
                        <strong>{inactiveCount}</strong>
                    </div>
                </div>

            </div>

            {/* Advertisement Content */}
            <div className="advertisements-content">

                <div className="advertisements-content-header">
                    <div>
                        <h3>All Advertisements</h3>
                        <p>
                            Promotional images and videos uploaded
                            for customer display.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="advertisements-refresh-btn"
                        onClick={loadAdvertisements}
                        disabled={isLoading}
                    >
                        {isLoading ? "Refreshing..." : "Refresh"}
                    </button>
                </div>

                {/* Empty State */}
                {advertisements.length === 0 ? (
                    <div className="advertisements-empty">
                        <FaBullhorn />

                        <h3>No Advertisements Available</h3>

                        <p>
                            No advertisements have been added
                            to your restaurant yet.
                        </p>
                    </div>
                ) : (

                    /* Advertisement Cards */
                    <div className="advertisements-grid">

                        {advertisements.map((advertisement) => (
                            <article
                                className="advertisement-card"
                                key={advertisement._id}
                            >

                                {/* Media Preview */}
                                <div className="advertisement-media">

                                    {advertisement.mediaType === "video" ? (
                                        <video
                                            src={advertisement.mediaUrl}
                                            controls
                                            muted
                                            preload="metadata"
                                        />
                                    ) : (
                                        <img
                                            src={advertisement.mediaUrl}
                                            alt={advertisement.title}
                                        />
                                    )}

                                    <span className="advertisement-media-type">
                                        {advertisement.mediaType === "video" ? (
                                            <>
                                                <FaVideo />
                                                Video
                                            </>
                                        ) : (
                                            <>
                                                <FaImage />
                                                Image
                                            </>
                                        )}
                                    </span>

                                </div>

                                {/* Card Details */}
                                <div className="advertisement-card-body">

                                    <div className="advertisement-card-title-row">
                                        <h3>{advertisement.title}</h3>

                                        <span
                                            className={`advertisement-status ${advertisement.isActive
                                                    ? "active"
                                                    : "inactive"
                                                }`}
                                        >
                                            {advertisement.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </div>

                                    <p className="advertisement-description">
                                        {advertisement.description ||
                                            "No description added."}
                                    </p>

                                    {/* Scheduling Dates */}
                                    <div className="advertisement-dates">

                                        <div>
                                            <FaCalendarAlt />

                                            <span>
                                                Start:{" "}
                                                {formatDate(
                                                    advertisement.startDate
                                                )}
                                            </span>
                                        </div>

                                        <div>
                                            <FaCalendarAlt />

                                            <span>
                                                End:{" "}
                                                {formatDate(
                                                    advertisement.endDate
                                                )}
                                            </span>
                                        </div>

                                    </div>

                                    {/* Read Only Status */}
                                    <div className="advertisement-card-actions">
                                        <span
                                            className={`advertisement-status ${advertisement.isActive
                                                    ? "active"
                                                    : "inactive"
                                                }`}
                                        >
                                            {advertisement.isActive
                                                ? "Currently Active"
                                                : "Currently Inactive"}
                                        </span>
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

export default Advertisements;
