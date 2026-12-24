
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Megaphone,
    Plus,
    Search,
    RefreshCw,
    Pencil,
    Trash2,
    X,
    Image as ImageIcon,
    Video,
    CalendarDays,
    Store,
    Eye,
    ToggleLeft,
    ToggleRight
} from "lucide-react";

import api from "../../services/api";

import {
    getAdvertisements,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement
} from "../../services/superAdminAdvertisementService";

import "./SuperAdminAdvertisements.css";

const initialForm = {
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    isActive: true
};

const formatDate = (date) => {
    if (!date) return "N/A";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "N/A";

    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const toDateTimeLocal = (date) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    const localDate = new Date(
        parsed.getTime() - parsed.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
};

const SuperAdminAdvertisements = () => {
    const fileInputRef = useRef(null);
    const restaurantRequestRef = useRef(0);
    const advertisementRequestRef = useRef(0);

    const [restaurants, setRestaurants] = useState([]);
    const [selectedRestaurant, setSelectedRestaurant] = useState("");

    const [advertisements, setAdvertisements] = useState([]);

    const [loadingRestaurants, setLoadingRestaurants] = useState(true);
    const [loadingAdvertisements, setLoadingAdvertisements] = useState(false);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState(initialForm);
    const [media, setMedia] = useState(null);
    const [existingMedia, setExistingMedia] = useState(null);
    const [preview, setPreview] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Load restaurants
    const fetchRestaurants = useCallback(async () => {
        const requestId = ++restaurantRequestRef.current;

        try {
            setLoadingRestaurants(true);
            setError("");

            const response = await api.get(
                "/super-admin/restaurants?limit=100"
            );

            if (requestId !== restaurantRequestRef.current) return;

            const list = response.data?.restaurants || [];

            setRestaurants(list);

            setSelectedRestaurant((current) => {
                if (current && list.some((item) => item._id === current)) {
                    return current;
                }

                return list[0]?._id || "";
            });
        } catch (err) {
            if (requestId !== restaurantRequestRef.current) return;

            setError(
                err.response?.data?.message ||
                "Unable to load restaurants."
            );
        } finally {
            if (requestId === restaurantRequestRef.current) {
                setLoadingRestaurants(false);
            }
        }
    }, []);

    // Load selected restaurant advertisements
    const fetchAdvertisements = useCallback(async (restaurantId) => {
        const requestId = ++advertisementRequestRef.current;

        if (!restaurantId) {
            setAdvertisements([]);
            setLoadingAdvertisements(false);
            return;
        }

        try {
            setLoadingAdvertisements(true);
            setError("");

            const response = await getAdvertisements(restaurantId);

            if (requestId !== advertisementRequestRef.current) return;

            setAdvertisements(response.advertisements || []);
        } catch (err) {
            if (requestId !== advertisementRequestRef.current) return;

            setAdvertisements([]);

            setError(
                err.response?.data?.message ||
                "Unable to load advertisements."
            );
        } finally {
            if (requestId === advertisementRequestRef.current) {
                setLoadingAdvertisements(false);
            }
        }
    }, []);

    // Initial restaurant loading
    useEffect(() => {
        const timer = window.setTimeout(() => {
            fetchRestaurants();
        }, 0);

        return () => {
            window.clearTimeout(timer);
            restaurantRequestRef.current += 1;
        };
    }, [fetchRestaurants]);

    // Load advertisements when restaurant changes
    useEffect(() => {
        const timer = window.setTimeout(() => {
            fetchAdvertisements(selectedRestaurant);
        }, 0);

        return () => {
            window.clearTimeout(timer);
            advertisementRequestRef.current += 1;
        };
    }, [selectedRestaurant, fetchAdvertisements]);

    // Preview cleanup
    useEffect(() => {
        return () => {
            if (preview.startsWith("blob:")) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    const clearPreview = () => {
        setPreview("");
    };

    const resetForm = () => {
        setForm(initialForm);
        setMedia(null);
        setExistingMedia(null);
        setEditingId(null);
        clearPreview();

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        resetForm();
        setError("");
    };

    const openCreateModal = () => {
        resetForm();
        setError("");
        setSuccess("");
        setModalOpen(true);
    };

    const openEditModal = (advertisement) => {
        resetForm();

        setEditingId(advertisement._id);

        setForm({
            title: advertisement.title || "",
            description: advertisement.description || "",
            startDate: toDateTimeLocal(advertisement.startDate),
            endDate: toDateTimeLocal(advertisement.endDate),
            isActive: Boolean(advertisement.isActive)
        });

        setExistingMedia({
            url: advertisement.mediaUrl,
            type: advertisement.mediaType
        });

        setPreview(advertisement.mediaUrl || "");

        setError("");
        setSuccess("");
        setModalOpen(true);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleMediaChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "video/mp4",
            "video/webm",
            "video/quicktime"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError(
                "Only JPG, PNG, WEBP, GIF, MP4 and WEBM files are allowed."
            );
            e.target.value = "";
            return;
        }

        if (file.size > 50 * 1024 * 1024) {
            setError("Media file size must not exceed 50 MB.");
            e.target.value = "";
            return;
        }

        setMedia(file);
        setExistingMedia(null);
        setPreview(URL.createObjectURL(file));
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedRestaurant) {
            setError("Please select a restaurant.");
            return;
        }

        if (!form.title.trim()) {
            setError("Advertisement title is required.");
            return;
        }

        if (!form.startDate || !form.endDate) {
            setError("Start date and end date are required.");
            return;
        }

        if (new Date(form.endDate) <= new Date(form.startDate)) {
            setError("End date must be after start date.");
            return;
        }

        if (!editingId && !media) {
            setError("Please select an advertisement image or video.");
            return;
        }

        const formData = {
            title: form.title.trim(),
            description: form.description.trim(),
            startDate: form.startDate,
            endDate: form.endDate,
            isActive: form.isActive
        };

        if (media) {
            formData.media = media;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (editingId) {
                await updateAdvertisement(
                    selectedRestaurant,
                    editingId,
                    formData
                );

                setSuccess("Advertisement updated successfully.");
            } else {
                await createAdvertisement(
                    selectedRestaurant,
                    formData
                );

                setSuccess("Advertisement created successfully.");
            }

            setModalOpen(false);
            resetForm();

            await fetchAdvertisements(selectedRestaurant);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save advertisement."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (advertisement) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${advertisement.title}"?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteAdvertisement(
                selectedRestaurant,
                advertisement._id
            );

            setSuccess("Advertisement deleted successfully.");

            await fetchAdvertisements(selectedRestaurant);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete advertisement."
            );
        }
    };

    const handleToggleStatus = async (advertisement) => {
        try {
            setError("");
            setSuccess("");

            await updateAdvertisement(
                selectedRestaurant,
                advertisement._id,
                {
                    isActive: !advertisement.isActive
                }
            );

            setSuccess("Advertisement status updated successfully.");

            await fetchAdvertisements(selectedRestaurant);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update advertisement status."
            );
        }
    };

    const filteredAdvertisements = advertisements.filter((advertisement) => {
        const query = search.toLowerCase();

        return (
            advertisement.title?.toLowerCase().includes(query) ||
            advertisement.description?.toLowerCase().includes(query)
        );
    });

    const activeCount = advertisements.filter(
        (item) => item.isActive
    ).length;

    const inactiveCount = advertisements.length - activeCount;

    const selectedRestaurantName =
        restaurants.find((item) => item._id === selectedRestaurant)
            ?.restaurantName || "Selected Restaurant";

    const handleRefresh = () => {
        setError("");
        setSuccess("");

        fetchRestaurants();

        if (selectedRestaurant) {
            fetchAdvertisements(selectedRestaurant);
        }
    };

    return (
        <div className="super-advertisements-page">

            <div className="super-advertisements-header">
                <div>
                    <div className="super-advertisements-heading">
                        <div className="super-advertisements-heading-icon">
                            <Megaphone size={23} />
                        </div>

                        <div>
                            <h2>Advertisement Management</h2>
                            <p>
                                Manage restaurant advertisements from one place.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    className="super-advertisements-refresh"
                    onClick={handleRefresh}
                    disabled={loadingRestaurants || loadingAdvertisements}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && !modalOpen && (
                <div className="super-advertisements-alert error">
                    {error}
                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="super-advertisements-alert success">
                    {success}
                    <button
                        type="button"
                        onClick={() => setSuccess("")}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="super-advertisements-restaurant-select">
                <div className="super-advertisements-select-label">
                    <Store size={19} />

                    <div>
                        <strong>Select Restaurant</strong>
                        <span>
                            Choose a restaurant to manage its advertisements.
                        </span>
                    </div>
                </div>

                <select
                    value={selectedRestaurant}
                    onChange={(e) => {
                        setSelectedRestaurant(e.target.value);
                        setSearch("");
                        setSuccess("");
                        setError("");
                    }}
                    disabled={loadingRestaurants}
                >
                    <option value="">
                        {loadingRestaurants
                            ? "Loading restaurants..."
                            : "Select Restaurant"}
                    </option>

                    {restaurants.map((restaurant) => (
                        <option
                            key={restaurant._id}
                            value={restaurant._id}
                        >
                            {restaurant.restaurantName || restaurant.name}
                        </option>
                    ))}
                </select>
            </div>

            {selectedRestaurant && (
                <>
                    <div className="super-advertisements-selected-name">
                        <span>Managing advertisements for</span>
                        <strong>{selectedRestaurantName}</strong>
                    </div>

                    <div className="super-advertisements-stats">
                        <div className="super-advertisements-stat-card">
                            <div className="super-advertisements-stat-icon total">
                                <Megaphone size={21} />
                            </div>

                            <div>
                                <span>Total Advertisements</span>
                                <h3>{advertisements.length}</h3>
                            </div>
                        </div>

                        <div className="super-advertisements-stat-card">
                            <div className="super-advertisements-stat-icon active">
                                <Eye size={21} />
                            </div>

                            <div>
                                <span>Active Advertisements</span>
                                <h3>{activeCount}</h3>
                            </div>
                        </div>

                        <div className="super-advertisements-stat-card">
                            <div className="super-advertisements-stat-icon inactive">
                                <ToggleLeft size={21} />
                            </div>

                            <div>
                                <span>Inactive Advertisements</span>
                                <h3>{inactiveCount}</h3>
                            </div>
                        </div>
                    </div>

                    <div className="super-advertisements-content">

                        <div className="super-advertisements-toolbar">
                            <div>
                                <h3>Advertisements</h3>
                                <p>
                                    View and manage all restaurant advertisements.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="super-advertisements-add-btn"
                                onClick={openCreateModal}
                            >
                                <Plus size={18} />
                                Add Advertisement
                            </button>
                        </div>

                        <div className="super-advertisements-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search advertisements..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        {loadingAdvertisements ? (
                            <div className="super-advertisements-loading">
                                <RefreshCw className="spin" size={25} />
                                <span>Loading advertisements...</span>
                            </div>
                        ) : filteredAdvertisements.length === 0 ? (
                            <div className="super-advertisements-empty">
                                <Megaphone size={42} />

                                <h3>No Advertisements Found</h3>

                                <p>
                                    {search
                                        ? "No advertisements match your search."
                                        : "This restaurant does not have any advertisements yet."}
                                </p>

                                {!search && (
                                    <button
                                        type="button"
                                        onClick={openCreateModal}
                                    >
                                        <Plus size={17} />
                                        Add First Advertisement
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="super-advertisements-grid">
                                {filteredAdvertisements.map((advertisement) => (
                                    <div
                                        className="super-advertisement-card"
                                        key={advertisement._id}
                                    >
                                        <div className="super-advertisement-media">
                                            {advertisement.mediaType === "video" ? (
                                                <video
                                                    src={advertisement.mediaUrl}
                                                    controls
                                                    preload="metadata"
                                                />
                                            ) : (
                                                <img
                                                    src={advertisement.mediaUrl}
                                                    alt={advertisement.title}
                                                />
                                            )}

                                            <span
                                                className={`super-advertisement-status ${advertisement.isActive
                                                        ? "active"
                                                        : "inactive"
                                                    }`}
                                            >
                                                {advertisement.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </div>

                                        <div className="super-advertisement-card-body">
                                            <div className="super-advertisement-card-title">
                                                <h4>{advertisement.title}</h4>

                                                {advertisement.mediaType === "video" ? (
                                                    <Video size={17} />
                                                ) : (
                                                    <ImageIcon size={17} />
                                                )}
                                            </div>

                                            <p className="super-advertisement-description">
                                                {advertisement.description ||
                                                    "No description available."}
                                            </p>

                                            <div className="super-advertisement-dates">
                                                <div>
                                                    <CalendarDays size={15} />
                                                    <span>
                                                        Start: {formatDate(advertisement.startDate)}
                                                    </span>
                                                </div>

                                                <div>
                                                    <CalendarDays size={15} />
                                                    <span>
                                                        End: {formatDate(advertisement.endDate)}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="super-advertisement-actions">
                                                <button
                                                    type="button"
                                                    className="super-advertisement-toggle"
                                                    onClick={() =>
                                                        handleToggleStatus(advertisement)
                                                    }
                                                    title="Change advertisement status"
                                                >
                                                    {advertisement.isActive ? (
                                                        <ToggleRight size={19} />
                                                    ) : (
                                                        <ToggleLeft size={19} />
                                                    )}

                                                    {advertisement.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="edit"
                                                    onClick={() =>
                                                        openEditModal(advertisement)
                                                    }
                                                    title="Edit advertisement"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="delete"
                                                    onClick={() =>
                                                        handleDelete(advertisement)
                                                    }
                                                    title="Delete advertisement"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            {!selectedRestaurant && !loadingRestaurants && (
                <div className="super-advertisements-empty">
                    <Store size={42} />
                    <h3>Select a Restaurant</h3>
                    <p>
                        Select a restaurant above to manage its advertisements.
                    </p>
                </div>
            )}

            {modalOpen && (
                <div
                    className="super-advertisements-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="super-advertisements-modal">
                        <div className="super-advertisements-modal-header">
                            <div>
                                <h3>
                                    {editingId
                                        ? "Edit Advertisement"
                                        : "Add Advertisement"}
                                </h3>

                                <p>
                                    {editingId
                                        ? "Update advertisement details."
                                        : "Create a new restaurant advertisement."}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {error && (
                                <div className="super-advertisements-alert error">
                                    {error}
                                </div>
                            )}

                            <div className="super-advertisements-form-group">
                                <label>Advertisement Title *</label>

                                <input
                                    type="text"
                                    name="title"
                                    value={form.title}
                                    onChange={handleInputChange}
                                    placeholder="Enter advertisement title"
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="super-advertisements-form-group">
                                <label>Description</label>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter advertisement description"
                                    rows={3}
                                    maxLength={500}
                                />
                            </div>

                            <div className="super-advertisements-form-row">
                                <div className="super-advertisements-form-group">
                                    <label>Start Date *</label>

                                    <input
                                        type="datetime-local"
                                        name="startDate"
                                        value={form.startDate}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className="super-advertisements-form-group">
                                    <label>End Date *</label>

                                    <input
                                        type="datetime-local"
                                        name="endDate"
                                        value={form.endDate}
                                        onChange={handleInputChange}
                                        min={form.startDate || undefined}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="super-advertisements-form-group">
                                <label>
                                    Advertisement Image / Video
                                    {!editingId && " *"}
                                </label>

                                <div
                                    className="super-advertisements-upload"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                                        onChange={handleMediaChange}
                                        hidden
                                    />

                                    <ImageIcon size={25} />

                                    <strong>
                                        {media
                                            ? media.name
                                            : "Choose Image or Video"}
                                    </strong>

                                    <span>
                                        JPG, PNG, WEBP, GIF, MP4, WEBM · Maximum 50 MB
                                    </span>
                                </div>

                                {preview && (
                                    <div className="super-advertisements-preview">
                                        {media?.type.startsWith("video/") ||
                                            (!media && existingMedia?.type === "video") ? (
                                            <video src={preview} controls />
                                        ) : (
                                            <img
                                                src={preview}
                                                alt="Advertisement preview"
                                            />
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                clearPreview();
                                                setMedia(null);
                                                setExistingMedia(null);

                                                if (fileInputRef.current) {
                                                    fileInputRef.current.value = "";
                                                }
                                            }}
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            <label className="super-advertisements-checkbox">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={form.isActive}
                                    onChange={handleInputChange}
                                />

                                <span>Advertisement is active</span>
                            </label>

                            <div className="super-advertisements-modal-actions">
                                <button
                                    type="button"
                                    className="cancel"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Advertisement"
                                            : "Create Advertisement"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SuperAdminAdvertisements;
