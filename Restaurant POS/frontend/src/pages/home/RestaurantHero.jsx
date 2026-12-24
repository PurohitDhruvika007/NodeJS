
import { Link } from "react-router-dom";

import {
    FaArrowRight,
    FaChartLine,
    FaCheck,
    FaClock,
    FaClipboardList,
    FaCreditCard,
    FaUsers,
    FaUtensils,
    FaTable,
    FaLayerGroup,
    FaShieldAlt,
    FaBolt
} from "react-icons/fa";

import "./RestaurantHero.css";

const plans = [
    {
        name: "3 Months Plan",
        description: "Restaurant POS subscription for 3 months.",
        price: "999",
        duration: "3 months",
        users: "Up to 10 users",
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management"
        ]
    },
    {
        name: "6 Months Plan",
        description: "Restaurant POS subscription for 6 months.",
        price: "1,799",
        duration: "6 months",
        users: "Up to 20 users",
        popular: true,
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management"
        ]
    },
    {
        name: "1 Year Plan",
        description: "Restaurant POS subscription for 1 year.",
        price: "2,999",
        duration: "12 months",
        users: "Up to 50 users",
        bestValue: true,
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management"
        ]
    }
];

const features = [
    {
        icon: <FaClipboardList />,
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

function RestaurantHero() {
    return (
        <main className="restropro-page">

            {/* NAVBAR */}

            <header className="restropro-navbar">
                <div className="restropro-nav-container">

                    <Link to="/" className="restropro-brand">
                        <div className="restropro-brand-icon">
                            <FaUtensils />
                        </div>

                        <div className="restropro-brand-text">
                            <h2>RestroPro</h2>
                            <span>Restaurant Management</span>
                        </div>
                    </Link>

                    <nav className="restropro-navigation">
                        <a href="#features">Features</a>
                        <a href="#pricing">Pricing</a>
                        <a href="#about">About</a>
                    </nav>

                    <div className="restropro-nav-actions">
                        <Link
                            to="/login"
                            className="restropro-signin"
                        >
                            Sign In
                        </Link>

                        <a
                            href="#pricing"
                            className="restropro-get-started"
                        >
                            Get Started
                            <FaArrowRight />
                        </a>
                    </div>

                </div>
            </header>

            {/* HERO SECTION */}

            <section className="restropro-hero">
                <div className="restropro-hero-container">

                    <div className="restropro-hero-content">

                        <span className="restropro-eyebrow">
                            <span></span>
                            SMART RESTAURANT MANAGEMENT
                        </span>

                        <h1>
                            Run Your Restaurant
                            <br />
                            <span>Smarter & Faster.</span>
                        </h1>

                        <p>
                            Manage orders, tables, payments, staff and
                            your restaurant operations from one simple
                            platform. Focus on serving great food while
                            we simplify your daily management.
                        </p>

                        <div className="restropro-hero-actions">

                            <a
                                href="#pricing"
                                className="restropro-primary-button"
                            >
                                Explore Plans
                                <FaArrowRight />
                            </a>

                            <Link
                                to="/login"
                                className="restropro-secondary-button"
                            >
                                Existing Restaurant? Sign In
                            </Link>

                        </div>

                        <div className="restropro-trust-points">
                            <div>
                                <FaCheck />
                                <span>Easy to use</span>
                            </div>

                            <div>
                                <FaCheck />
                                <span>14 Days Free Trial</span>
                            </div>

                            <div>
                                <FaCheck />
                                <span>All-in-one platform</span>
                            </div>
                        </div>

                    </div>

                    {/* DASHBOARD PREVIEW */}

                    <div className="restropro-dashboard-area">

                        <div className="restropro-dashboard-decoration"></div>

                        <div className="restropro-dashboard">

                            <div className="restropro-dashboard-topbar">
                                <div className="restropro-dashboard-brand">
                                    <div>
                                        <FaUtensils />
                                    </div>
                                    <strong>Restaurant Overview</strong>
                                </div>

                                <span className="restropro-dashboard-status">
                                    <i></i>
                                    Active
                                </span>
                            </div>

                            <div className="restropro-dashboard-welcome">
                                <div>
                                    <span>RESTAURANT DASHBOARD</span>
                                    <h3>Welcome Back!</h3>
                                </div>

                                <div className="restropro-dashboard-avatar">
                                    RP
                                </div>
                            </div>

                            <div className="restropro-dashboard-stats">

                                <div className="restropro-stat-card">
                                    <div className="restropro-stat-icon orders">
                                        <FaClipboardList />
                                    </div>
                                    <span>Orders</span>
                                    <strong>Manage</strong>
                                    <small>Track every order</small>
                                </div>

                                <div className="restropro-stat-card">
                                    <div className="restropro-stat-icon tables">
                                        <FaTable />
                                    </div>
                                    <span>Tables</span>
                                    <strong>Organize</strong>
                                    <small>Manage seating</small>
                                </div>

                            </div>

                            <div className="restropro-dashboard-bottom">

                                <div className="restropro-dashboard-bottom-icon">
                                    <FaLayerGroup />
                                </div>

                                <div>
                                    <strong>Everything in one place</strong>
                                    <span>Simple restaurant operations</span>
                                </div>

                                <FaArrowRight className="restropro-dashboard-arrow" />

                            </div>

                        </div>

                        <div className="restropro-trial-card">
                            <div className="restropro-trial-icon">
                                <FaClock />
                            </div>

                            <div>
                                <strong>14 Days</strong>
                                <span>Free Trial</span>
                            </div>
                        </div>

                    </div>

                </div>
            </section>

            {/* FEATURES */}

            <section
                className="restropro-features"
                id="features"
            >
                <div className="restropro-section-container">

                    <div className="restropro-section-heading">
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

                    <div className="restropro-feature-grid">

                        {features.map((feature, index) => (
                            <article
                                className="restropro-feature-card"
                                key={feature.title}
                            >
                                <div className="restropro-feature-icon">
                                    {feature.icon}
                                </div>

                                <span className="restropro-feature-number">
                                    0{index + 1}
                                </span>

                                <h3>{feature.title}</h3>

                                <p>{feature.description}</p>

                                <div className="restropro-feature-line"></div>
                            </article>
                        ))}

                    </div>

                </div>
            </section>

            {/* PRICING */}

            <section
                className="restropro-pricing"
                id="pricing"
            >
                <div className="restropro-section-container">

                    <div className="restropro-section-heading">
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

                    <div className="restropro-pricing-grid">

                        {plans.map((plan) => (
                            <article
                                className={`restropro-plan-card ${plan.popular ? "popular-plan" : ""
                                    }`}
                                key={plan.name}
                            >

                                {plan.popular && (
                                    <div className="restropro-plan-badge">
                                        MOST POPULAR
                                    </div>
                                )}

                                {plan.bestValue && (
                                    <div className="restropro-plan-badge best-value">
                                        BEST VALUE
                                    </div>
                                )}

                                <div className="restropro-plan-content">

                                    <div className="restropro-plan-icon">
                                        <FaCreditCard />
                                    </div>

                                    <h3>{plan.name}</h3>

                                    <p className="restropro-plan-description">
                                        {plan.description}
                                    </p>

                                    <div className="restropro-plan-price">
                                        <strong>₹{plan.price}</strong>
                                        <span>/ {plan.duration}</span>
                                    </div>

                                    <div className="restropro-trial-included">
                                        <FaCheck />
                                        Includes 14 Days Free Trial
                                    </div>

                                    <div className="restropro-plan-users">
                                        <FaUsers />
                                        {plan.users}
                                    </div>

                                    <div className="restropro-plan-divider"></div>

                                    <ul className="restropro-plan-features">
                                        {plan.features.map((feature) => (
                                            <li key={feature}>
                                                <FaCheck />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>

                                    <Link
                                        to="/login"
                                        className={`restropro-plan-button ${plan.popular
                                                ? "featured-plan-button"
                                                : ""
                                            }`}
                                    >
                                        See All Features
                                        <FaArrowRight />
                                    </Link>

                                    <Link
                                        to="/login"
                                        className="restropro-free-trial-link"
                                    >
                                        Try This for Free
                                    </Link>

                                </div>

                            </article>
                        ))}

                    </div>

                    <p className="restropro-pricing-note">
                        All plans include access to the RestroPro
                        restaurant management platform.
                    </p>

                </div>
            </section>

            {/* ABOUT */}

            <section
                className="restropro-about"
                id="about"
            >
                <div className="restropro-about-container">

                    <div className="restropro-about-content">

                        <span className="restropro-about-eyebrow">
                            BUILT FOR RESTAURANTS
                        </span>

                        <h2>
                            Spend Less Time Managing.
                            <br />
                            <span>More Time Growing.</span>
                        </h2>

                        <p>
                            From taking orders to managing your team,
                            RestroPro brings your restaurant operations
                            together in a simple and organized workspace.
                        </p>

                        <Link
                            to="/login"
                            className="restropro-about-button"
                        >
                            Find Your Plans
                            <FaArrowRight />
                        </Link>

                    </div>

                    <div className="restropro-about-visual">

                        <div className="restropro-about-circle">
                            <FaUtensils />
                        </div>

                        <div className="restropro-about-floating-card">
                            <div>
                                <FaShieldAlt />
                            </div>

                            <strong>Simple. Smart. Reliable.</strong>
                            <span>
                                Everything your restaurant needs in one place.
                            </span>
                        </div>

                        <div className="restropro-about-decoration"></div>

                    </div>

                </div>
            </section>

            {/* FOOTER */}

            <footer className="restropro-footer">

                <div className="restropro-footer-main">

                    <Link to="/" className="restropro-footer-brand">
                        <div className="restropro-brand-icon">
                            <FaUtensils />
                        </div>

                        <div>
                            <h3>RestroPro</h3>
                            <span>Restaurant Management</span>
                        </div>
                    </Link>

                    <div className="restropro-footer-links">
                        <a href="#features">Features</a>
                        <a href="#pricing">Pricing</a>
                        <a href="#about">About</a>
                        <Link to="/login">Sign In</Link>
                    </div>

                </div>

                <div className="restropro-footer-bottom">
                    <p>
                        © {new Date().getFullYear()} RestroPro.
                        All rights reserved.
                    </p>

                    <span>
                        Restaurant Management System
                    </span>
                </div>

            </footer>

        </main>
    );
}

export default RestaurantHero;
