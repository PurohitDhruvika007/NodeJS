
import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import AdvertisementDisplay from "../../components/public/AdvertisementDisplay";
import "./CustomerDisplay.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const ACTIVE_STATUSES = ["Pending", "Preparing", "Ready"];

const CustomerDisplay = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const restaurantId = new URLSearchParams(
        window.location.search
    ).get("restaurantId");

    const fetchOrders = useCallback(async (signal) => {
        if (!restaurantId) {
            setError(
                "Restaurant link is invalid. Please check the display URL."
            );
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/public/customer-display/orders?restaurantId=${encodeURIComponent(
                    restaurantId
                )}`,
                { signal }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load current orders."
                );
            }

            setOrders(
                (data.orders || []).filter((order) =>
                    ACTIVE_STATUSES.includes(order.status)
                )
            );

            setError("");
        } catch (err) {
            if (err.name !== "AbortError") {
                setError(err.message || "Unable to load orders.");
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, [restaurantId]);

    useEffect(() => {
        const controller = new AbortController();

        const initialFetch = setTimeout(() => {
            fetchOrders(controller.signal);
        }, 0);

        const interval = setInterval(() => {
            fetchOrders(controller.signal);
        }, 5000);

        return () => {
            clearTimeout(initialFetch);
            clearInterval(interval);
            controller.abort();
        };
    }, [fetchOrders]);

    const displayOrders = useMemo(() => {
        return [...orders].sort(
            (a, b) =>
                new Date(a.createdAt) - new Date(b.createdAt)
        );
    }, [orders]);

    const getStatusClass = (status) => {
        switch (status) {
            case "Pending":
                return "customer-status-pending";

            case "Preparing":
                return "customer-status-preparing";

            case "Ready":
                return "customer-status-ready";

            default:
                return "";
        }
    };

    return (
        <main className="customer-display-page">
            <section className="customer-display-ad">
                <AdvertisementDisplay restaurantId={restaurantId} />
            </section>

            <section className="customer-display-orders">
                <header className="customer-display-header">
                    <div>
                        <span className="customer-display-eyebrow">
                            RESTAURANT
                        </span>

                        <h1>Order Status</h1>

                        <p>Track your order in real time</p>
                    </div>

                    <div className="customer-order-count">
                        <strong>{displayOrders.length}</strong>
                        <span>Active Orders</span>
                    </div>
                </header>

                <div className="customer-orders-content">
                    {loading ? (
                        <div className="customer-display-message">
                            Loading orders...
                        </div>
                    ) : error ? (
                        <div className="customer-display-message customer-display-error">
                            {error}
                        </div>
                    ) : displayOrders.length === 0 ? (
                        <div className="customer-display-empty">
                            <div className="customer-empty-icon">
                                <span />
                                <span />
                                <span />
                            </div>

                            <h2>No Active Orders</h2>

                            <p>
                                New orders will appear here automatically.
                            </p>
                        </div>
                    ) : (
                        <div className="customer-order-list">
                            {displayOrders.map((order, index) => (
                                <article
                                    className="customer-order-card"
                                    key={order._id}
                                >
                                    <div className="customer-order-info">
                                        <span className="customer-order-label">
                                            ORDER
                                        </span>

                                        <h2>
                                            #{String(index + 1).padStart(2, "0")}
                                        </h2>

                                        <p>
                                            {order.table?.tableNumber
                                                ? `Table ${order.table.tableNumber}`
                                                : "Restaurant Order"}
                                        </p>
                                    </div>

                                    <div
                                        className={`customer-order-status ${getStatusClass(
                                            order.status
                                        )}`}
                                    >
                                        <span className="customer-status-dot" />
                                        {order.status}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>

                <footer className="customer-display-footer">
                    <span className="customer-live-dot" />
                    Live Order Updates
                </footer>
            </section>
        </main>
    );
};

export default CustomerDisplay;
