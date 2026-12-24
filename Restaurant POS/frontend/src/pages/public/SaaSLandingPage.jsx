import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import {
    FaUtensils,
    FaChartLine,
    FaUsers,
    FaLayerGroup,
    FaCheckCircle,
    FaArrowRight,
    FaClock,
    FaShieldAlt,
    FaStar,
    FaTimes
} from "react-icons/fa";

import {
    fetchPublicSubscriptionPlans
} from "../../redux/slices/subscriptionSlice";

import "./SaaSLandingPage.css";

const formatPrice = (price, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 0
    }).format(Number(price) || 0);
};

function SaaSLandingPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        publicPlans = [],
        publicPlansLoading = false,
        publicPlansError = null
    } = useSelector((state) => state.subscriptions || {});

    const [selectedPlan, setSelectedPlan] = useState(null);

    useEffect(() => {
        dispatch(fetchPublicSubscriptionPlans());
    }, [dispatch]);

    const paidPlans = useMemo(() => {
        return [...publicPlans]
            .filter((plan) => (
                plan.isActive !== false &&
                !plan.isTrialPlan &&
                Number(plan.durationMonths) > 0
            ))
            .sort((a, b) => (
                Number(a.durationMonths) - Number(b.durationMonths)
            ));
    }, [publicPlans]);

    const features = [
        {
            icon: <FaUtensils />,
            title: "Order Management",
            description:
                "Manage dine-in, takeaway and online orders from a centralized system."
        },
        {
            icon: <FaChartLine />,
            title: "Reports & Analytics",
            description:
                "Understand your restaurant performance with organized business reports."
        },
        {
            icon: <FaUsers />,
            title: "Staff Management",
            description:
                "Manage employee access and restaurant operations with role-based controls."
        },
        {
            icon: <FaLayerGroup />,
            title: "Centralized Management",
            description:
                "Keep your important restaurant activities connected in one place."
        }
    ];

    const choosePlan = (plan) => {
        if (!plan?._id) return;

        setSelectedPlan(null);
        navigate(`/checkout/${plan._id}`);
    };

    return (
        <div className="saas-landing-page">

            {/* Header */}
            <header className="saas-header">
                <Link to="/" className="saas-brand">
                    <span className="saas-brand-icon">
                        <FaUtensils />
                    </span>

                    <span>
                        <strong>RestroPro</strong>
                        <small>Restaurant Management System</small>
                    </span>
                </Link>

                <nav className="saas-navigation">
                    <a href="#features">Features</a>
                    <a href="#pricing">Pricing</a>
                    <a href="#about">About</a>
                </nav>

                <div className="saas-header-actions">
                    <Link to="/login" className="saas-signin-btn">
                        Sign In
                    </Link>

                    <a href="#pricing" className="saas-header-cta">
                        Get Started <FaArrowRight />
                    </a>
                </div>
            </header>

            {/* Hero */}
            <section className="saas-hero">
                <div className="saas-hero-content">
                    <span className="saas-eyebrow">
                        SMART RESTAURANT MANAGEMENT
                    </span>

                    <h1>
                        Run Your Restaurant
                        <span> Smarter & Faster.</span>
                    </h1>

                    <p>
                        Manage orders, tables, payments, staff and your
                        restaurant operations from one simple platform.
                        Focus on serving great food while we simplify
                        your daily management.
                    </p>

                    <div className="saas-hero-actions">
                        <a href="#pricing" className="saas-primary-btn">
                            Explore Plans <FaArrowRight />
                        </a>

                        <Link to="/login" className="saas-secondary-btn">
                            Existing Restaurant? Sign In
                        </Link>
                    </div>

                    <div className="saas-hero-benefits">
                        <span>
                            <FaCheckCircle /> Easy to use
                        </span>

                        <span>
                            <FaClock /> 14 Days Free Trial
                        </span>

                        <span>
                            <FaCheckCircle /> All-in-one platform
                        </span>
                    </div>
                </div>

                <div className="saas-hero-visual">
                    <div className="saas-dashboard-preview">
                        <div className="saas-preview-top">
                            <div>
                                <span className="saas-preview-dot"></span>
                                <span className="saas-preview-dot"></span>
                                <span className="saas-preview-dot"></span>
                            </div>

                            <span>Restaurant Overview</span>
                        </div>

                        <div className="saas-preview-body">
                            <h3>Welcome Back!</h3>

                            <div className="saas-preview-grid">
                                <div className="saas-preview-card">
                                    <FaUtensils />
                                    <strong>Orders</strong>
                                    <span>Manage</span>
                                    <small>Track every order</small>
                                </div>

                                <div className="saas-preview-card">
                                    <FaLayerGroup />
                                    <strong>Tables</strong>
                                    <span>Organize</span>
                                    <small>Manage seating</small>
                                </div>
                            </div>

                            <div className="saas-preview-bottom">
                                <FaChartLine />

                                <div>
                                    <strong>Everything in one place</strong>
                                    <small>Simple restaurant operations</small>
                                </div>
                            </div>

                            <div className="saas-preview-trial">
                                <FaStar />

                                <div>
                                    <strong>14 Days</strong>
                                    <small>Free Trial</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="saas-features-section" id="features">
                <div className="saas-section-heading">
                    <span>POWERFUL FEATURES</span>

                    <h2>
                        Everything Your Restaurant
                        <br />
                        Needs to Grow
                    </h2>

                    <p>
                        One platform to simplify restaurant operations
                        and help you manage your business efficiently.
                    </p>
                </div>

                <div className="saas-features-grid">
                    {features.map((feature, index) => (
                        <div className="saas-feature-card" key={index}>
                            <div className="saas-feature-icon">
                                {feature.icon}
                            </div>

                            <h3>{feature.title}</h3>
                            <p>{feature.description}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Pricing */}
            <section className="saas-pricing-section" id="pricing">
                <div className="saas-section-heading">
                    <span>SIMPLE & TRANSPARENT PRICING</span>

                    <h2>
                        Choose the Right Plan
                        <br />
                        for Your Restaurant
                    </h2>

                    <p>
                        Start with a 14-day free trial and choose a
                        subscription that works for your business.
                    </p>
                </div>

                {publicPlansLoading ? (
                    <div className="saas-pricing-message">
                        Loading subscription plans...
                    </div>
                ) : publicPlansError ? (
                    <div className="saas-pricing-message saas-pricing-error">
                        {typeof publicPlansError === "string"
                            ? publicPlansError
                            : "Unable to load subscription plans. Please try again."}

                        <button
                            type="button"
                            onClick={() => dispatch(fetchPublicSubscriptionPlans())}
                        >
                            Retry
                        </button>
                    </div>
                ) : paidPlans.length === 0 ? (
                    <div className="saas-pricing-message">
                        Subscription plans are currently unavailable.
                        Please check back later.
                    </div>
                ) : (
                    <div className="saas-pricing-grid">
                        {paidPlans.map((plan) => {
                            const isPopular =
                                Number(plan.durationMonths) === 6;

                            const isBestValue =
                                Number(plan.durationMonths) === 12;

                            return (
                                <div
                                    className={`saas-pricing-card ${isPopular ? "popular-plan" : ""}`}
                                    key={plan._id}
                                >
                                    {isPopular && (
                                        <div className="saas-popular-badge">
                                            MOST POPULAR
                                        </div>
                                    )}

                                    {isBestValue && (
                                        <div className="saas-value-badge">
                                            BEST VALUE
                                        </div>
                                    )}

                                    <h3>{plan.name}</h3>

                                    <p className="saas-plan-description">
                                        {plan.description}
                                    </p>

                                    <div className="saas-plan-price">
                                        <strong>
                                            {formatPrice(
                                                plan.price,
                                                plan.currency
                                            )}
                                        </strong>

                                        <span>
                                            / {plan.durationMonths} months
                                        </span>
                                    </div>

                                    <div className="saas-trial-highlight">
                                        <FaCheckCircle />
                                        Includes 14 Days Free Trial
                                    </div>

                                    <div className="saas-plan-users">
                                        Up to {plan.maxUsers} users
                                    </div>

                                    <div className="saas-plan-features">
                                        {(plan.features || []).slice(0, 4).map(
                                            (feature, index) => (
                                                <div key={index}>
                                                    <FaCheckCircle />
                                                    <span>{feature}</span>
                                                </div>
                                            )
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="saas-plan-learn-more"
                                        onClick={() => setSelectedPlan(plan)}
                                    >
                                        See All Features
                                    </button>

                                    <button
                                        type="button"
                                        className="saas-choose-plan-btn"
                                        onClick={() => choosePlan(plan)}
                                    >
                                        Try This for Free <FaArrowRight />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* About */}
            <section className="saas-about-section" id="about">
                <div className="saas-about-content">
                    <span>BUILT FOR RESTAURANTS</span>

                    <h2>
                        Spend Less Time Managing.
                        <br />
                        More Time Growing.
                    </h2>

                    <p>
                        From taking orders to managing your team,
                        RestroPro brings your restaurant operations
                        together in a simple and organized workspace.
                    </p>

                    <a href="#pricing" className="saas-primary-btn">
                        Find Your Plans <FaArrowRight />
                    </a>
                </div>

                <div className="saas-about-visual">
                    <div className="saas-about-icon">
                        <FaShieldAlt />
                    </div>

                    <h3>Simple. Smart. Reliable.</h3>

                    <p>
                        Everything your restaurant needs in one place.
                    </p>
                </div>
            </section>

            {/* Footer */}
            <footer className="saas-footer">
                <div className="saas-footer-brand">
                    <strong>RestroPro</strong>
                    <span>Restaurant Management System</span>
                </div>

                <div className="saas-footer-links">
                    <a href="#features">Features</a>
                    <a href="#pricing">Pricing</a>
                    <Link to="/login">Sign In</Link>
                </div>

                <p>© 2026 RestroPro. All rights reserved.</p>
            </footer>

            {/* Plan Details Modal */}
            {selectedPlan && (
                <div
                    className="saas-modal-overlay"
                    onClick={() => setSelectedPlan(null)}
                >
                    <div
                        className="saas-plan-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="saas-modal-close"
                            onClick={() => setSelectedPlan(null)}
                            aria-label="Close plan details"
                        >
                            <FaTimes />
                        </button>

                        <span className="saas-modal-eyebrow">
                            SUBSCRIPTION PLAN DETAILS
                        </span>

                        <h2>{selectedPlan.name}</h2>

                        <p>{selectedPlan.description}</p>

                        <div className="saas-modal-price">
                            {formatPrice(
                                selectedPlan.price,
                                selectedPlan.currency
                            )}

                            <small>
                                / {selectedPlan.durationMonths} months
                            </small>
                        </div>

                        <div className="saas-trial-highlight">
                            <FaCheckCircle />
                            Includes 14 Days Free Trial
                        </div>

                        <h3>All Included Features</h3>

                        <div className="saas-modal-features">
                            {(selectedPlan.features || []).map(
                                (feature, index) => (
                                    <div key={index}>
                                        <FaCheckCircle />
                                        {feature}
                                    </div>
                                )
                            )}
                        </div>

                        <p className="saas-modal-users">
                            Maximum users: {selectedPlan.maxUsers}
                        </p>

                        <button
                            type="button"
                            className="saas-choose-plan-btn"
                            onClick={() => choosePlan(selectedPlan)}
                        >
                            Try This for Free <FaArrowRight />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SaaSLandingPage;