
import { useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { applyRestaurantBranding } from "../../utils/restaurantBranding";
import "./RestaurantSettings.css";

const initialForm = {
    name: "",
    address: "",
    phone: "",
    email: "",
    gstin: ""
};

const RestaurantSettings = () => {
    const [formData, setFormData] = useState(initialForm);
    const [logo, setLogo] = useState(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fileInputRef = useRef(null);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/restaurant-settings");
                const settings = response.data?.settings || {};

                setFormData({
                    name: settings.name || "",
                    address: settings.address || "",
                    phone: settings.phone || "",
                    email: settings.email || "",
                    gstin: settings.gstin || ""
                });

                setLogoPreview(settings.logo || "");
                applyRestaurantBranding(settings);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load restaurant settings."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setError("");
        setSuccess("");
    };

    const handleLogoChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Logo size must not exceed 5 MB.");
            event.target.value = "";
            return;
        }

        setLogo(file);
        setLogoPreview(URL.createObjectURL(file));
        setError("");
        setSuccess("");
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            return "Restaurant name is required.";
        }

        if (!formData.address.trim()) {
            return "Restaurant address is required.";
        }

        const normalizedPhone = formData.phone.replace(/[\s()-]/g, "");

        if (!/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {
            return "Please enter a valid phone number.";
        }

        if (
            formData.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
        ) {
            return "Please enter a valid email address.";
        }

        const gstin = formData.gstin.trim().toUpperCase();

        if (
            gstin &&
            !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)
        ) {
            return "Please enter a valid GSTIN.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        try {
            setSaving(true);

            const payload = new FormData();

            payload.append("name", formData.name.trim());
            payload.append("address", formData.address.trim());
            payload.append("phone", formData.phone.trim());
            payload.append("email", formData.email.trim());
            payload.append("gstin", formData.gstin.trim().toUpperCase());

            if (logo) {
                payload.append("logo", logo);
            }

            const response = await api.put(
                "/restaurant-settings",
                payload
            );

            const settings = response.data?.settings || {};

            setFormData({
                name: settings.name || "",
                address: settings.address || "",
                phone: settings.phone || "",
                email: settings.email || "",
                gstin: settings.gstin || ""
            });

            setLogoPreview(settings.logo || "");
            setLogo(null);

            applyRestaurantBranding(settings);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            setSuccess(
                response.data?.message ||
                "Restaurant settings saved successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save restaurant settings."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="restaurant-settings-loading">
                <div className="settings-spinner"></div>
                <p>Loading restaurant settings...</p>
            </div>
        );
    }

    return (
        <div className="restaurant-settings-page">
            <div className="restaurant-settings-header">
                <div>
                    <h2>Restaurant Settings</h2>
                    <p>Manage your restaurant information and branding.</p>
                </div>
            </div>

            <form
                className="restaurant-settings-card"
                onSubmit={handleSubmit}
            >
                <div className="settings-section-heading">
                    <h3>Restaurant Information</h3>
                    <p>Update the details used across your POS system.</p>
                </div>

                {error && (
                    <div className="settings-alert settings-alert-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="settings-alert settings-alert-success">
                        {success}
                    </div>
                )}

                <div className="settings-logo-section">
                    <div className="settings-logo-preview">
                        {logoPreview ? (
                            <img src={logoPreview} alt="Restaurant logo" />
                        ) : (
                            <span>Logo</span>
                        )}
                    </div>

                    <div className="settings-logo-content">
                        <h4>Restaurant Logo</h4>
                        <p>Upload PNG, JPG or WEBP image. Maximum size 5 MB.</p>

                        <label
                            htmlFor="restaurant-logo"
                            className="settings-upload-button"
                        >
                            Choose Logo
                        </label>

                        <input
                            ref={fileInputRef}
                            id="restaurant-logo"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleLogoChange}
                            hidden
                        />

                        {logo && (
                            <span className="settings-selected-file">
                                {logo.name}
                            </span>
                        )}
                    </div>
                </div>

                <div className="settings-form-grid">
                    <div className="settings-form-group">
                        <label htmlFor="name">
                            Restaurant Name <span>*</span>
                        </label>
                        <input
                            id="name"
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Enter restaurant name"
                            maxLength={100}
                            required
                        />
                    </div>

                    <div className="settings-form-group">
                        <label htmlFor="phone">
                            Phone Number <span>*</span>
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="Enter phone number"
                            required
                        />
                    </div>

                    <div className="settings-form-group settings-full-width">
                        <label htmlFor="address">
                            Restaurant Address <span>*</span>
                        </label>
                        <textarea
                            id="address"
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="Enter complete restaurant address"
                            rows={4}
                            maxLength={500}
                            required
                        />
                    </div>

                    <div className="settings-form-group">
                        <label htmlFor="email">Email Address</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="Enter email address"
                        />
                    </div>

                    <div className="settings-form-group">
                        <label htmlFor="gstin">GSTIN</label>
                        <input
                            id="gstin"
                            type="text"
                            name="gstin"
                            value={formData.gstin}
                            onChange={handleChange}
                            placeholder="Enter GSTIN"
                            maxLength={15}
                        />
                    </div>
                </div>

                <div className="settings-form-footer">
                    <button
                        type="submit"
                        className="settings-save-button"
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save Settings"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RestaurantSettings;
