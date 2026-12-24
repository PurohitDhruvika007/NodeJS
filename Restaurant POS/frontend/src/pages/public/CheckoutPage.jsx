import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    FaArrowLeft,
    FaArrowRight,
    FaCheckCircle,
    FaClock,
    FaShieldAlt,
    FaUtensils,
    FaUsers
} from "react-icons/fa";

import {
    fetchPublicSubscriptionPlans
} from "../../redux/slices/subscriptionSlice";

import "./CheckoutPage.css";

const formatPrice = (price, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 0
    }).format(Number(price) || 0);
};

function CheckoutPage() {
    const { planId } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        publicPlans = [],
        publicPlansLoading = false,
        publicPlansError = null
    } = useSelector((state) => state.subscriptions || {});

    useEffect(() => {
        if (!publicPlans.length) {
            dispatch(fetchPublicSubscriptionPlans());
        }
    }, [dispatch, publicPlans.length]);

    const selectedPlan = useMemo(() => {
        return publicPlans.find(
            (plan) => String(plan._id) === String(planId)
        );
    }, [publicPlans, planId]);

    const isLoading = publicPlansLoading && !publicPlans.length;

    const handleContinue = () => {
        if (!selectedPlan?._id) return;

        navigate(
            `/register?planId=${encodeURIComponent(selectedPlan._id)}`
        );
    };

    if (isLoading) {
        return (
            <div className="checkout-page">
                <div className="checkout-message">
                    Loading your selected plan...
                </div>
            </div>
        );
    }

    if (publicPlansError && !selectedPlan) {
        return (
            <div className="checkout-page">
                <div className="checkout-message checkout-error">
                    <h2>Unable to Load Plan</h2>

                    <p>
                        We could not load the selected subscription plan.
                        Please try again.
                    </p>

                    <button
                        type="button"
                        onClick={() => dispatch(fetchPublicSubscriptionPlans())}
                    >
                        Retry
                    </button>

                    <Link to="/" className="checkout-back-link">
                        <FaArrowLeft />
                        Back to Plans
                    </Link>
                </div>
            </div>
        );
    }

    if (!selectedPlan || selectedPlan.isActive === false) {
        return (
            <div className="checkout-page">
                <div className="checkout-message">
                    <h2>Plan Not Available</h2>

                    <p>
                        This subscription plan is unavailable or has
                        been deactivated.
                    </p>

                    <Link to="/" className="checkout-primary-btn">
                        View Available Plans
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">

            {/* Header */}
            <header className="checkout-header">
                <Link to="/" className="checkout-brand">
                    <span className="checkout-brand-icon">
                        <FaUtensils />
                    </span>

                    <span>
                        <strong>RestroPro</strong>
                        <small>Restaurant Management System</small>
                    </span>
                </Link>

                <Link to="/" className="checkout-back-link">
                    <FaArrowLeft />
                    Back to Plans
                </Link>
            </header>

            <main className="checkout-main">

                {/* Heading */}
                <div className="checkout-heading">
                    <span>START YOUR FREE TRIAL</span>

                    <h1>
                        Your Restaurant's
                        <br />
                        Journey Starts Here.
                    </h1>

                    <p>
                        Confirm your selected plan and continue to
                        restaurant registration.
                    </p>
                </div>

                <div className="checkout-content">

                    {/* Plan Summary */}
                    <section className="checkout-plan-card">
                        <div className="checkout-plan-top">
                            <div>
                                <span className="checkout-plan-label">
                                    SELECTED SUBSCRIPTION
                                </span>

                                <h2>{selectedPlan.name}</h2>
                            </div>

                            <div className="checkout-plan-icon">
                                <FaShieldAlt />
                            </div>
                        </div>

                        <p className="checkout-plan-description">
                            {selectedPlan.description}
                        </p>

                        <div className="checkout-price">
                            <strong>
                                {formatPrice(
                                    selectedPlan.price,
                                    selectedPlan.currency
                                )}
                            </strong>

                            <span>
                                / {selectedPlan.durationMonths} months
                            </span>
                        </div>

                        <div className="checkout-divider"></div>

                        <div className="checkout-included-heading">
                            Included in your plan
                        </div>

                        <div className="checkout-feature-list">
                            {(selectedPlan.features || []).map(
                                (feature, index) => (
                                    <div key={index}>
                                        <FaCheckCircle />
                                        <span>{feature}</span>
                                    </div>
                                )
                            )}
                        </div>

                        <div className="checkout-user-limit">
                            <FaUsers />

                            <span>
                                Supports up to {selectedPlan.maxUsers} users
                            </span>
                        </div>
                    </section>

                    {/* Trial Information */}
                    <section className="checkout-trial-card">
                        <div className="checkout-trial-icon">
                            <FaClock />
                        </div>

                        <span className="checkout-trial-label">
                            YOUR FREE TRIAL
                        </span>

                        <h2>14 Days. Completely Free.</h2>

                        <p>
                            Get access to your restaurant management
                            system for 14 days without making any payment.
                        </p>

                        <div className="checkout-trial-points">
                            <div>
                                <FaCheckCircle />
                                <span>14 days of full trial access</span>
                            </div>

                            <div>
                                <FaCheckCircle />
                                <span>No payment required during registration</span>
                            </div>

                            <div>
                                <FaCheckCircle />
                                <span>Reminders begin during the last 2 days</span>
                            </div>

                            <div>
                                <FaCheckCircle />
                                <span>
                                    Payment required after trial expiry to
                                    continue using the POS
                                </span>
                            </div>
                        </div>

                        <div className="checkout-payment-note">
                            <strong>Payment is not required now.</strong>

                            <span>
                                Your selected plan will be used when your
                                free trial ends.
                            </span>
                        </div>

                        <button
                            type="button"
                            className="checkout-primary-btn"
                            onClick={handleContinue}
                        >
                            Continue to Registration
                            <FaArrowRight />
                        </button>

                        <p className="checkout-secure-note">
                            <FaShieldAlt />
                            No payment details required at this stage.
                        </p>
                    </section>
                </div>

                {/* Footer */}
                <div className="checkout-footer-note">
                    © 2026 RestroPro. All rights reserved.
                </div>
            </main>
        </div>
    );
}

export default CheckoutPage;