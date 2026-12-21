
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, CalendarDays, CreditCard, Building2, Package } from "lucide-react";
import {
    fetchSubscriptionById,
    clearSelectedSubscription,
    clearSubscriptionError
} from "../../redux/slices/subscriptionSlice";
import "./SubscriptionDetails.css";

const SubscriptionDetails = () => {
    const { id } = useParams();
    const dispatch = useDispatch();

    const {
        selectedSubscription,
        isLoading,
        error
    } = useSelector((state) => state.subscriptions);

    useEffect(() => {
        dispatch(fetchSubscriptionById(id));

        return () => {
            dispatch(clearSelectedSubscription());
            dispatch(clearSubscriptionError());
        };
    }, [dispatch, id]);

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatCurrency = (amount) => {
        return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
    };

    if (isLoading) {
        return (
            <div className="subscription-details-loading">
                <div className="subscription-details-spinner"></div>
                <p>Loading subscription details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="subscription-details-page">
                <Link to="/super-admin/subscriptions" className="subscription-back-link">
                    <ArrowLeft size={18} /> Back to Subscriptions
                </Link>
                <div className="subscription-details-error">{error}</div>
            </div>
        );
    }

    if (!selectedSubscription) {
        return (
            <div className="subscription-details-page">
                <Link to="/super-admin/subscriptions" className="subscription-back-link">
                    <ArrowLeft size={18} /> Back to Subscriptions
                </Link>
                <div className="subscription-details-empty">
                    Subscription details not found.
                </div>
            </div>
        );
    }

    const subscription = selectedSubscription;
    const restaurant = subscription.restaurant || {};
    const plan = subscription.plan || {};

    return (
        <div className="subscription-details-page">
            <div className="subscription-details-heading">
                <div>
                    <Link to="/super-admin/subscriptions" className="subscription-back-link">
                        <ArrowLeft size={18} /> Back to Subscriptions
                    </Link>

                    <h1>Subscription Details</h1>
                    <p>View complete subscription information.</p>
                </div>

                <span className={`subscription-status-badge ${String(subscription.status || "unknown").toLowerCase()}`}>
                    {subscription.status || "Unknown"}
                </span>
            </div>

            <div className="subscription-details-grid">
                <div className="subscription-detail-card">
                    <div className="subscription-detail-card-heading">
                        <Building2 size={20} />
                        <h3>Restaurant Information</h3>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Restaurant Name</span>
                        <strong>{restaurant.restaurantName || restaurant.name || "N/A"}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Email</span>
                        <strong>{restaurant.email || "N/A"}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Phone</span>
                        <strong>{restaurant.phone || "N/A"}</strong>
                    </div>
                </div>

                <div className="subscription-detail-card">
                    <div className="subscription-detail-card-heading">
                        <Package size={20} />
                        <h3>Plan Information</h3>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Plan Name</span>
                        <strong>{plan.name || "N/A"}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Plan Price</span>
                        <strong>{formatCurrency(plan.price)}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Duration</span>
                        <strong>{plan.duration || "N/A"}</strong>
                    </div>
                </div>

                <div className="subscription-detail-card">
                    <div className="subscription-detail-card-heading">
                        <CreditCard size={20} />
                        <h3>Payment Information</h3>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Amount</span>
                        <strong>{formatCurrency(subscription.amount)}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Payment Status</span>
                        <strong>{subscription.paymentStatus || "N/A"}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Payment Method</span>
                        <strong>{subscription.paymentMethod || "N/A"}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Transaction ID</span>
                        <strong>{subscription.transactionId || "N/A"}</strong>
                    </div>
                </div>

                <div className="subscription-detail-card">
                    <div className="subscription-detail-card-heading">
                        <CalendarDays size={20} />
                        <h3>Subscription Period</h3>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Start Date</span>
                        <strong>{formatDate(subscription.startDate)}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>End Date</span>
                        <strong>{formatDate(subscription.endDate)}</strong>
                    </div>

                    <div className="subscription-detail-row">
                        <span>Created At</span>
                        <strong>{formatDate(subscription.createdAt)}</strong>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionDetails;
