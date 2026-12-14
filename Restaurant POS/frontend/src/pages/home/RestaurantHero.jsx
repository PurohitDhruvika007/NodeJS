
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    FaArrowRight,
    FaClock,
    FaMapMarkerAlt,
    FaPhoneAlt,
    FaUtensils
} from "react-icons/fa";

import restaurantSettingsService from "../../services/restaurantSettingsService";

import heroImage from "../../assets/hero.png";

import "./RestaurantHero.css";

function RestaurantHero() {
    const [restaurant, setRestaurant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchRestaurant = async () => {
            try {
                setLoading(true);
                setError("");

                const data =
                    await restaurantSettingsService.getRestaurantSettings();

                setRestaurant(data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load restaurant information."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchRestaurant();
    }, []);

    const restaurantName =
        restaurant?.name || "Signature";

    const operatingDays =
        restaurant?.operatingDays || [];

    const formatDays = (days) => {
        if (!days.length) return "Not configured";

        if (days.length === 7) return "Every day";

        return days.join(", ");
    };

    const formatTime = (time) => {
        if (!time) return "Not configured";

        const [hours, minutes] = time.split(":");

        const date = new Date();
        date.setHours(Number(hours), Number(minutes), 0, 0);

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    };

    const getTimingText = () => {
        if (!restaurant?.openTime || !restaurant?.closeTime) {
            return "Timings not configured";
        }

        return `${formatTime(restaurant.openTime)} - ${formatTime(
            restaurant.closeTime
        )}`;
    };

    return (
        <main className="restaurant-hero-page">
            <header className="restaurant-hero-header">
                <Link to="/" className="restaurant-brand">
                    {restaurant?.logo ? (
                        <img
                            src={restaurant.logo}
                            alt={`${restaurantName} logo`}
                            className="restaurant-brand-logo"
                        />
                    ) : (
                        <div className="restaurant-brand-icon">
                            <FaUtensils />
                        </div>
                    )}

                    <div>
                        <h2>{restaurantName}</h2>
                        <span>Where Taste Becomes Art</span>
                    </div>
                </Link>

                <Link
                    to="/login"
                    className="restaurant-header-login"
                >
                    Sign In
                </Link>
            </header>

            <section className="restaurant-hero-main">
                <div className="restaurant-hero-content">
                    <span className="restaurant-hero-eyebrow">
                        <span className="restaurant-eyebrow-line"></span>
                        WELCOME TO {restaurantName.toUpperCase()}
                    </span>

                    <h1>
                        Experience
                        <br />
                        <span>Exceptional Taste.</span>
                    </h1>

                    <p className="restaurant-hero-description">
                        Discover a place where delicious food,
                        memorable moments and exceptional hospitality
                        come together.
                    </p>

                    <div className="restaurant-hero-actions">
                        <Link
                            to="/login"
                            className="restaurant-enter-button"
                        >
                            Enter Restaurant
                            <FaArrowRight />
                        </Link>

                        <a
                            href="#restaurant-information"
                            className="restaurant-explore-button"
                        >
                            Explore Details
                        </a>
                    </div>

                    <div className="restaurant-hero-divider"></div>

                    <div
                        className="restaurant-hero-contact"
                        id="restaurant-information"
                    >
                        <div className="restaurant-contact-item">
                            <FaClock />
                            <div>
                                <span>Opening Hours</span>
                                <strong>{getTimingText()}</strong>
                            </div>
                        </div>

                        <div className="restaurant-contact-item">
                            <FaMapMarkerAlt />
                            <div>
                                <span>Our Location</span>
                                <strong>
                                    {restaurant?.address || "Address not configured"}
                                </strong>
                            </div>
                        </div>

                        <div className="restaurant-contact-item">
                            <FaPhoneAlt />
                            <div>
                                <span>Contact Us</span>
                                <strong>
                                    {restaurant?.phone || "Phone not configured"}
                                </strong>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="restaurant-hero-visual">
                    <div className="restaurant-hero-image-frame">
                        <img
                            src={heroImage}
                            alt="Restaurant dining experience"
                        />
                    </div>

                    <div className="restaurant-hero-image-label">
                        <span>THE ART OF DINING</span>
                        <strong>Made with passion.</strong>
                    </div>

                    <div className="restaurant-hero-decoration"></div>
                </div>
            </section>

            <section className="restaurant-information-section">
                <div className="restaurant-information-heading">
                    <span>PLAN YOUR VISIT</span>
                    <h2>Restaurant Information</h2>
                </div>

                <div className="restaurant-information-grid">
                    <div className="restaurant-information-card">
                        <FaClock />
                        <h3>Opening Hours</h3>
                        <p>{getTimingText()}</p>
                    </div>

                    <div className="restaurant-information-card">
                        <FaUtensils />
                        <h3>Operating Days</h3>
                        <p>{formatDays(operatingDays)}</p>
                    </div>

                    <div className="restaurant-information-card">
                        <FaMapMarkerAlt />
                        <h3>Address</h3>
                        <p>{restaurant?.address || "Not configured"}</p>
                    </div>

                    <div className="restaurant-information-card">
                        <FaPhoneAlt />
                        <h3>Contact</h3>
                        <p>{restaurant?.phone || "Not configured"}</p>
                    </div>
                </div>
            </section>

            {loading && (
                <div className="restaurant-hero-loading">
                    Loading restaurant information...
                </div>
            )}

            {error && (
                <div className="restaurant-hero-error" role="alert">
                    {error}
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                    >
                        Retry
                    </button>
                </div>
            )}

            <footer className="restaurant-hero-footer">
                <p>
                    © {new Date().getFullYear()} {restaurantName}.
                    All rights reserved.
                </p>

                <span>Where Taste Becomes Art</span>
            </footer>
        </main>
    );
}

export default RestaurantHero;
