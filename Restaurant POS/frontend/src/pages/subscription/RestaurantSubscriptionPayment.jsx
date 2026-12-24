
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../../services/api";

import {
    fetchPublicSubscriptionPlans,
    fetchMySubscriptionPayments,
    submitRestaurantSubscriptionPayment,
    clearOwnerPaymentError
} from "../../redux/slices/subscriptionSlice";

import "./RestaurantSubscriptionPayment.css";

const formatCurrency = (amount, currency = "INR") =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency
    }).format(Number(amount || 0));

const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getStatusClass = (status) =>
    String(status || "Pending").toLowerCase();

const RestaurantSubscriptionPayment = () => {
    const dispatch = useDispatch();

    const {
        mySubscriptionPayments = [],
        ownerPaymentLoading,
        ownerPaymentSubmitting,
        ownerPaymentError,
        publicPlans = [],
        publicPlansLoading,
        publicPlansError
    } = useSelector((state) => state.subscriptions);

    const [subscription, setSubscription] = useState(null);
    const [loadingSubscription, setLoadingSubscription] = useState(true);
    const [subscriptionError, setSubscriptionError] = useState("");

    const [selectedPlanId, setSelectedPlanId] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("UPI");
    const [transactionId, setTransactionId] = useState("");
    const [notes, setNotes] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadSubscription = useCallback(async () => {
        try {
            setLoadingSubscription(true);
            setSubscriptionError("");

            const response = await api.get(
                "/subscription-payments/current"
            );

            const currentSubscription =
                response.data?.subscription ||
                response.data?.data?.subscription ||
                null;

            setSubscription(currentSubscription);
        } catch (error) {
            setSubscriptionError(
                error.response?.data?.message ||
                "Unable to load your subscription details."
            );
        } finally {
            setLoadingSubscription(false);
        }
    }, []);

    useEffect(() => {
        const initializePage = async () => {
            await Promise.all([
                loadSubscription(),
                dispatch(fetchMySubscriptionPayments()),
                dispatch(fetchPublicSubscriptionPlans())
            ]);
        };

        initializePage();
    }, [dispatch, loadSubscription]);

    const availablePlans = useMemo(() => {
        return (Array.isArray(publicPlans) ? publicPlans : []).filter(
            (plan) =>
                plan.isActive === true &&
                plan.isTrialPlan !== true &&
                [3, 6, 12].includes(Number(plan.durationMonths)) &&
                Number(plan.price) > 0
        );
    }, [publicPlans]);

    // Default selection is derived during render.
    // No useEffect or setState is required for default plan selection.
    const selectedPlan = useMemo(() => {
        return (
            availablePlans.find(
                (plan) => plan._id === selectedPlanId
            ) ||
            availablePlans[0] ||
            null
        );
    }, [availablePlans, selectedPlanId]);

    const hasPendingPayment = useMemo(
        () =>
            mySubscriptionPayments.some(
                (payment) => payment.status === "Pending"
            ),
        [mySubscriptionPayments]
    );

    const isRestricted =
        subscription?.status === "Suspended" ||
        subscription?.status === "Cancelled";

    // Backend current-subscription endpoint updates expired Trial/Active
    // subscriptions to Expired. This avoids Date.now() during render.
    const isSubscriptionActive =
        subscription?.status === "Trial" ||
        subscription?.status === "Active";

    const canSubmitPayment =
        Boolean(subscription) &&
        !isSubscriptionActive &&
        !isRestricted &&
        !hasPendingPayment &&
        Boolean(selectedPlan) &&
        !ownerPaymentSubmitting;

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSuccessMessage("");
        setSubscriptionError("");
        dispatch(clearOwnerPaymentError());

        if (!selectedPlan?._id) {
            setSubscriptionError("Please select a subscription plan.");
            return;
        }

        if (!transactionId.trim()) {
            setSubscriptionError(
                "Please enter your transaction ID / UTR number."
            );
            return;
        }

        if (isSubscriptionActive) {
            setSubscriptionError(
                "Your current subscription is still active. You can renew after it expires."
            );
            return;
        }

        if (isRestricted) {
            setSubscriptionError(
                "Your subscription is restricted. Please contact the administrator."
            );
            return;
        }

        if (hasPendingPayment) {
            setSubscriptionError(
                "You already have a payment request pending verification."
            );
            return;
        }

        try {
            await dispatch(
                submitRestaurantSubscriptionPayment({
                    planId: selectedPlan._id,
                    paymentMethod,
                    transactionId: transactionId.trim(),
                    notes: notes.trim()
                })
            ).unwrap();

            setSuccessMessage(
                "Payment submitted successfully. Your new subscription is waiting for Super Admin verification."
            );

            setTransactionId("");
            setNotes("");

            await Promise.all([
                loadSubscription(),
                dispatch(fetchMySubscriptionPayments()).unwrap()
            ]);
        } catch {
            // Error is stored in Redux and displayed below.
        }
    };

    if (loadingSubscription) {
        return (
            <div className="subscription-payment-page">
                <div className="subscription-payment-loading">
                    Loading subscription details...
                </div>
            </div>
        );
    }

    const plan = subscription?.plan;

    return (
        <div className="subscription-payment-page">
            <div className="subscription-payment-container">

                <div className="subscription-payment-heading">
                    <div>
                        <span className="subscription-payment-eyebrow">
                            ACCOUNT SUBSCRIPTION
                        </span>

                        <h1>Subscription & Payment</h1>

                        <p>
                            View your subscription, choose a renewal plan
                            and track payment verification.
                        </p>
                    </div>
                </div>

                {subscriptionError && (
                    <div className="subscription-payment-alert error">
                        {subscriptionError}
                    </div>
                )}

                {successMessage && (
                    <div className="subscription-payment-alert success">
                        {successMessage}
                    </div>
                )}

                {ownerPaymentError && (
                    <div className="subscription-payment-alert error">
                        {ownerPaymentError}
                    </div>
                )}

                {publicPlansError && (
                    <div className="subscription-payment-alert error">
                        {publicPlansError}
                    </div>
                )}

                {subscription && (
                    <div className="subscription-payment-plan-card">
                        <div className="subscription-payment-plan-top">
                            <div>
                                <span className="subscription-payment-label">
                                    CURRENT SUBSCRIPTION
                                </span>

                                <h2>
                                    {plan?.name || "Subscription Plan"}
                                </h2>

                                <p>
                                    {plan?.description ||
                                        "Restaurant subscription"}
                                </p>
                            </div>

                            <span
                                className={`subscription-status ${getStatusClass(
                                    subscription.status
                                )}`}
                            >
                                {subscription.status}
                            </span>
                        </div>

                        <div className="subscription-payment-plan-details">
                            <div>
                                <span>Plan Amount</span>
                                <strong>
                                    {formatCurrency(
                                        subscription.amount ?? plan?.price,
                                        subscription.currency ||
                                        plan?.currency ||
                                        "INR"
                                    )}
                                </strong>
                            </div>

                            <div>
                                <span>Start Date</span>
                                <strong>
                                    {formatDate(subscription.startDate)}
                                </strong>
                            </div>

                            <div>
                                <span>Expiry Date</span>
                                <strong>
                                    {formatDate(subscription.endDate)}
                                </strong>
                            </div>

                            <div>
                                <span>Payment Status</span>
                                <strong>
                                    {subscription.paymentStatus ||
                                        "Not Available"}
                                </strong>
                            </div>
                        </div>
                    </div>
                )}

                {isSubscriptionActive && (
                    <div className="subscription-payment-info">
                        Your subscription is currently active. You can
                        submit a renewal after the current plan expires.
                    </div>
                )}

                {isRestricted && (
                    <div className="subscription-payment-alert error">
                        Your subscription is{" "}
                        {subscription.status.toLowerCase()}.
                        Please contact the administrator for assistance.
                    </div>
                )}

                {!isSubscriptionActive && !isRestricted && (
                    <div className="subscription-payment-form-card">
                        <div className="subscription-payment-section-heading">
                            <div>
                                <h2>Choose Your Subscription Plan</h2>
                                <p>
                                    Select a 3, 6 or 12 month plan.
                                    Your new subscription will activate
                                    after payment verification.
                                </p>
                            </div>
                        </div>

                        {publicPlansLoading ? (
                            <div className="subscription-payment-empty">
                                Loading available plans...
                            </div>
                        ) : availablePlans.length === 0 ? (
                            <div className="subscription-payment-empty">
                                No paid subscription plans are currently
                                available. Please contact the administrator.
                            </div>
                        ) : (
                            <>
                                <div className="subscription-plan-options">
                                    {availablePlans.map((availablePlan) => (
                                        <button
                                            type="button"
                                            key={availablePlan._id}
                                            className={`subscription-plan-option ${selectedPlan?._id ===
                                                availablePlan._id
                                                ? "selected"
                                                : ""
                                                }`}
                                            onClick={() =>
                                                setSelectedPlanId(
                                                    availablePlan._id
                                                )
                                            }
                                            aria-pressed={
                                                selectedPlan?._id ===
                                                availablePlan._id
                                            }
                                        >
                                            <span className="subscription-plan-option-name">
                                                {availablePlan.name}
                                            </span>

                                            <strong>
                                                {formatCurrency(
                                                    availablePlan.price,
                                                    availablePlan.currency ||
                                                    "INR"
                                                )}
                                            </strong>

                                            <span>
                                                {availablePlan.durationMonths}{" "}
                                                months
                                            </span>

                                            {availablePlan.description && (
                                                <small>
                                                    {availablePlan.description}
                                                </small>
                                            )}
                                        </button>
                                    ))}
                                </div>

                                {selectedPlan && (
                                    <div className="subscription-selected-plan-summary">
                                        <span>Selected plan amount</span>

                                        <strong>
                                            {formatCurrency(
                                                selectedPlan.price,
                                                selectedPlan.currency || "INR"
                                            )}
                                        </strong>
                                    </div>
                                )}

                                {hasPendingPayment ? (
                                    <div className="subscription-payment-info">
                                        Your previous payment request is
                                        pending verification. Please wait
                                        for the administrator to verify it
                                        before submitting another payment.
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmit}>
                                        <div className="subscription-payment-section-heading subscription-payment-submit-heading">
                                            <div>
                                                <h2>Submit Payment Details</h2>
                                                <p>
                                                    Complete your payment using
                                                    the payment details shared
                                                    by the administrator, then
                                                    enter your transaction
                                                    reference.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="subscription-payment-form-grid">
                                            <div className="subscription-payment-field">
                                                <label>
                                                    Payment Method
                                                </label>

                                                <select
                                                    value={paymentMethod}
                                                    onChange={(event) =>
                                                        setPaymentMethod(
                                                            event.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="UPI">
                                                        UPI
                                                    </option>

                                                    <option value="Card">
                                                        Card
                                                    </option>

                                                    <option value="Net Banking">
                                                        Net Banking
                                                    </option>

                                                    <option value="Cash">
                                                        Cash
                                                    </option>

                                                    <option value="Other">
                                                        Other
                                                    </option>
                                                </select>
                                            </div>

                                            <div className="subscription-payment-field">
                                                <label>
                                                    Transaction ID / UTR Number
                                                </label>

                                                <input
                                                    type="text"
                                                    value={transactionId}
                                                    onChange={(event) =>
                                                        setTransactionId(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Enter transaction reference"
                                                    maxLength={100}
                                                    required
                                                />
                                            </div>

                                            <div className="subscription-payment-field full">
                                                <label>
                                                    Additional Notes (Optional)
                                                </label>

                                                <textarea
                                                    value={notes}
                                                    onChange={(event) =>
                                                        setNotes(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Add any additional payment information"
                                                    rows={3}
                                                    maxLength={500}
                                                />
                                            </div>
                                        </div>

                                        <div className="subscription-payment-info">
                                            Your payment will remain Pending
                                            until the Super Admin verifies
                                            the transaction. POS access will
                                            be restored after successful
                                            verification.
                                        </div>

                                        <button
                                            type="submit"
                                            className="subscription-payment-submit"
                                            disabled={!canSubmitPayment}
                                        >
                                            {ownerPaymentSubmitting
                                                ? "Submitting..."
                                                : "Submit Payment for Verification"}
                                        </button>
                                    </form>
                                )}
                            </>
                        )}
                    </div>
                )}

                <div className="subscription-payment-history-card">
                    <div className="subscription-payment-section-heading">
                        <div>
                            <h2>Payment History</h2>
                            <p>
                                Track all subscription payments submitted
                                by your restaurant.
                            </p>
                        </div>
                    </div>

                    {ownerPaymentLoading ? (
                        <div className="subscription-payment-empty">
                            Loading payment history...
                        </div>
                    ) : mySubscriptionPayments.length === 0 ? (
                        <div className="subscription-payment-empty">
                            No subscription payments found.
                        </div>
                    ) : (
                        <div className="subscription-payment-table-wrapper">
                            <table className="subscription-payment-table">
                                <thead>
                                    <tr>
                                        <th>Payment ID</th>
                                        <th>Plan</th>
                                        <th>Amount</th>
                                        <th>Method</th>
                                        <th>Transaction ID</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {mySubscriptionPayments.map((payment) => (
                                        <tr key={payment._id}>
                                            <td>
                                                {payment.paymentId ||
                                                    payment._id}
                                            </td>

                                            <td>
                                                {payment.plan?.name ||
                                                    payment.subscription?.plan?.name ||
                                                    "-"}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    payment.amount,
                                                    payment.currency || "INR"
                                                )}
                                            </td>

                                            <td>
                                                {payment.paymentMethod}
                                            </td>

                                            <td>
                                                {payment.transactionId || "-"}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    payment.createdAt ||
                                                    payment.paidAt
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`subscription-status ${getStatusClass(
                                                        payment.status
                                                    )}`}
                                                >
                                                    {payment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default RestaurantSubscriptionPayment;
