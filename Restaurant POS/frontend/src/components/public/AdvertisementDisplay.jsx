
import { useEffect, useState } from "react";
import "./AdvertisementDisplay.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const AdvertisementDisplay = ({ restaurantId }) => {
    const [advertisements, setAdvertisements] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const fetchAdvertisements = async () => {
            if (!restaurantId) {
                setAdvertisements([]);
                setLoading(false);
                return;
            }

            try {
                setLoading(true);

                const response = await fetch(
                    `${API_URL}/advertisements/public?restaurantId=${encodeURIComponent(
                        restaurantId
                    )}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Unable to load advertisements."
                    );
                }

                const activeAds = (data.advertisements || []).filter(
                    (ad) => ad.isActive !== false
                );

                setAdvertisements(activeAds);
                setCurrentIndex(0);
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Advertisement error:", error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchAdvertisements();

        return () => controller.abort();
    }, [restaurantId]);

    useEffect(() => {
        if (advertisements.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((previous) =>
                (previous + 1) % advertisements.length
            );
        }, 7000);

        return () => clearInterval(interval);
    }, [advertisements.length]);

    if (loading) {
        return (
            <div className="public-advertisement">
                <div className="public-ad-loading">
                    Loading offers...
                </div>
            </div>
        );
    }

    if (advertisements.length === 0) {
        return (
            <div className="public-advertisement public-ad-empty">
                <div>
                    <h2>Something Delicious Awaits!</h2>
                    <p>Explore our menu and order your favourites.</p>
                </div>
            </div>
        );
    }

    const advertisement = advertisements[currentIndex];

    const mediaUrl =
        advertisement.mediaUrl ||
        advertisement.imageUrl ||
        advertisement.videoUrl ||
        advertisement.media;

    const isVideo =
        advertisement.mediaType?.toLowerCase() === "video" ||
        mediaUrl?.match(/\.(mp4|webm|mov)(\?.*)?$/i);

    return (
        <section className="public-advertisement">
            <div className="public-ad-media">
                {isVideo ? (
                    <video
                        key={mediaUrl}
                        src={mediaUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                    />
                ) : (
                    <img
                        key={mediaUrl}
                        src={mediaUrl}
                        alt={advertisement.title || "Restaurant offer"}
                    />
                )}
            </div>

            <div className="public-ad-overlay">
                <div className="public-ad-content">
                    <span className="public-ad-label">
                        SPECIAL OFFER
                    </span>

                    <h2>{advertisement.title}</h2>

                    {advertisement.description && (
                        <p>{advertisement.description}</p>
                    )}
                </div>
            </div>

            {advertisements.length > 1 && (
                <div className="public-ad-dots">
                    {advertisements.map((ad, index) => (
                        <button
                            key={ad._id}
                            type="button"
                            className={
                                index === currentIndex ? "active" : ""
                            }
                            onClick={() => setCurrentIndex(index)}
                            aria-label={`Show advertisement ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </section>
    );
};

export default AdvertisementDisplay;
