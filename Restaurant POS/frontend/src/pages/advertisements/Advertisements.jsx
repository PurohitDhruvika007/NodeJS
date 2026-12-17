
import { useCallback, useEffect, useRef, useState } from "react";

import {
    FaBullhorn,
    FaPlus,
    FaEdit,
    FaTrash,
    FaTimes,
    FaImage,
    FaVideo,
    FaCloudUploadAlt,
    FaCalendarAlt,
    FaEye
} from "react-icons/fa";

import Loader from "../../components/common/Loader";
import advertisementService from "../../services/advertisementService";

import "./Advertisements.css";

const initialFormData = {
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    isActive: true
};

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again.";

const formatDate = (date) => {
    if (!date) return "No date";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const toInputDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
    const day = String(parsedDate.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

function Advertisements() {
    const fileInputRef = useRef(null);
    const previewObjectUrlRef = useRef(null);

    const [advertisements, setAdvertisements] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAdvertisement, setEditingAdvertisement] = useState(null);

    const [formData, setFormData] = useState(initialFormData);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [existingMediaType, setExistingMediaType] = useState("");

    const loadAdvertisements = useCallback(async (showLoader = false) => {
        try {
            if (showLoader) {
                setIsLoading(true);
            }

            setError("");

            const response =
                await advertisementService.getAdvertisements();

            setAdvertisements(response.advertisements || []);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            if (showLoader) {
                setIsLoading(false);
            }
        }
    }, []);

    // Initial API loading
    useEffect(() => {
        let isMounted = true;

        const fetchAdvertisements = async () => {
            try {
                const response =
                    await advertisementService.getAdvertisements();

                if (isMounted) {
                    setAdvertisements(response.advertisements || []);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(getErrorMessage(requestError));
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchAdvertisements();

        return () => {
            isMounted = false;
        };
    }, []);

    // Clean up temporary preview URL on unmount
    useEffect(() => {
        return () => {
            if (previewObjectUrlRef.current) {
                URL.revokeObjectURL(previewObjectUrlRef.current);
                previewObjectUrlRef.current = null;
            }
        };
    }, []);

    const clearPreviewUrl = () => {
        if (previewObjectUrlRef.current) {
            URL.revokeObjectURL(previewObjectUrlRef.current);
            previewObjectUrlRef.current = null;
        }

        setPreviewUrl("");
    };

    const resetForm = () => {
        clearPreviewUrl();

        setFormData(initialFormData);
        setSelectedFile(null);
        setExistingMediaType("");
        setEditingAdvertisement(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const openAddModal = () => {
        resetForm();
        setError("");
        setSuccess("");
        setIsModalOpen(true);
    };

    const openEditModal = (advertisement) => {
        clearPreviewUrl();

        setEditingAdvertisement(advertisement);

        setFormData({
            title: advertisement.title || "",
            description: advertisement.description || "",
            startDate: toInputDate(advertisement.startDate),
            endDate: toInputDate(advertisement.endDate),
            isActive: advertisement.isActive
        });

        setSelectedFile(null);
        setPreviewUrl(advertisement.mediaUrl || "");
        setExistingMediaType(advertisement.mediaType || "");

        setError("");
        setSuccess("");
        setIsModalOpen(true);
    };

    const closeModal = () => {
        if (isSubmitting) return;

        setIsModalOpen(false);
        resetForm();
    };

    const handleInputChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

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
            setError("Please select a valid image or video file.");
            event.target.value = "";
            return;
        }

        if (file.size > 50 * 1024 * 1024) {
            setError("File size must not exceed 50 MB.");
            event.target.value = "";
            return;
        }

        if (previewObjectUrlRef.current) {
            URL.revokeObjectURL(previewObjectUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(file);

        previewObjectUrlRef.current = objectUrl;

        setPreviewUrl(objectUrl);
        setSelectedFile(file);
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.title.trim()) {
            setError("Advertisement title is required.");
            return;
        }

        if (!editingAdvertisement && !selectedFile) {
            setError("Please select an image or video.");
            return;
        }

        if (
            formData.startDate &&
            formData.endDate &&
            new Date(formData.endDate) < new Date(formData.startDate)
        ) {
            setError("End date cannot be earlier than start date.");
            return;
        }

        const advertisementData = {
            title: formData.title.trim(),
            description: formData.description.trim(),
            startDate: formData.startDate || "",
            endDate: formData.endDate || "",
            isActive: String(formData.isActive)
        };

        if (selectedFile) {
            advertisementData.media = selectedFile;
        }

        try {
            setIsSubmitting(true);

            if (editingAdvertisement) {
                await advertisementService.updateAdvertisement(
                    editingAdvertisement._id,
                    advertisementData
                );

                setSuccess("Advertisement updated successfully.");
            } else {
                await advertisementService.createAdvertisement(
                    advertisementData
                );

                setSuccess("Advertisement created successfully.");
            }

            setIsModalOpen(false);
            resetForm();

            await loadAdvertisements();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setIsSubmitting(false);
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

            await advertisementService.deleteAdvertisement(
                advertisement._id
            );

            setAdvertisements((previous) =>
                previous.filter(
                    (item) => item._id !== advertisement._id
                )
            );

            setSuccess("Advertisement deleted successfully.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    };

    const handleToggleStatus = async (advertisement) => {
        try {
            setError("");
            setSuccess("");

            await advertisementService.updateAdvertisement(
                advertisement._id,
                {
                    isActive: String(!advertisement.isActive)
                }
            );

            setAdvertisements((previous) =>
                previous.map((item) =>
                    item._id === advertisement._id
                        ? {
                            ...item,
                            isActive: !item.isActive
                        }
                        : item
                )
            );
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    };

    const activeCount = advertisements.filter(
        (item) => item.isActive
    ).length;

    const inactiveCount = advertisements.length - activeCount;

    const previewIsVideo = selectedFile
        ? selectedFile.type.startsWith("video/")
        : existingMediaType === "video";

    if (isLoading && advertisements.length === 0) {
        return <Loader />;
    }

    return (
        <div className="advertisements-page">
            <div className="advertisements-page-header">
                <div>
                    <h1>Advertisements</h1>
                    <p>
                        Manage promotional images and videos displayed
                        on the public ordering screen.
                    </p>
                </div>

                <button
                    type="button"
                    className="advertisements-primary-btn"
                    onClick={openAddModal}
                >
                    <FaPlus />
                    Add Advertisement
                </button>
            </div>

            {error && !isModalOpen && (
                <div className="advertisements-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="advertisements-alert success">
                    {success}
                </div>
            )}

            <div className="advertisements-stats">
                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon total">
                        <FaBullhorn />
                    </div>

                    <div>
                        <span>Total Advertisements</span>
                        <strong>{advertisements.length}</strong>
                    </div>
                </div>

                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon active">
                        <FaEye />
                    </div>

                    <div>
                        <span>Active Advertisements</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>

                <div className="advertisements-stat-card">
                    <div className="advertisements-stat-icon inactive">
                        <FaTimes />
                    </div>

                    <div>
                        <span>Inactive Advertisements</span>
                        <strong>{inactiveCount}</strong>
                    </div>
                </div>
            </div>

            <div className="advertisements-content">
                <div className="advertisements-content-header">
                    <div>
                        <h3>All Advertisements</h3>
                        <p>
                            Images and videos uploaded for customer display
                        </p>
                    </div>

                    <button
                        type="button"
                        className="advertisements-refresh-btn"
                        onClick={() => loadAdvertisements(true)}
                        disabled={isLoading}
                    >
                        Refresh
                    </button>
                </div>

                {advertisements.length === 0 ? (
                    <div className="advertisements-empty">
                        <FaBullhorn />

                        <h3>No Advertisements Yet</h3>

                        <p>
                            Upload your first promotional image or video.
                        </p>

                        <button
                            type="button"
                            className="advertisements-primary-btn"
                            onClick={openAddModal}
                        >
                            <FaPlus />
                            Add Advertisement
                        </button>
                    </div>
                ) : (
                    <div className="advertisements-grid">
                        {advertisements.map((advertisement) => (
                            <article
                                className="advertisement-card"
                                key={advertisement._id}
                            >
                                <div className="advertisement-media">
                                    {advertisement.mediaType === "video" ? (
                                        <video
                                            src={advertisement.mediaUrl}
                                            controls
                                            muted
                                            preload="metadata"
                                        />
                                    ) : (
                                        <img
                                            src={advertisement.mediaUrl}
                                            alt={advertisement.title}
                                        />
                                    )}

                                    <span className="advertisement-media-type">
                                        {advertisement.mediaType === "video" ? (
                                            <>
                                                <FaVideo />
                                                Video
                                            </>
                                        ) : (
                                            <>
                                                <FaImage />
                                                Image
                                            </>
                                        )}
                                    </span>
                                </div>

                                <div className="advertisement-card-body">
                                    <div className="advertisement-card-title-row">
                                        <h3>{advertisement.title}</h3>

                                        <span
                                            className={`advertisement-status ${advertisement.isActive
                                                    ? "active"
                                                    : "inactive"
                                                }`}
                                        >
                                            {advertisement.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </div>

                                    <p className="advertisement-description">
                                        {advertisement.description ||
                                            "No description added."}
                                    </p>

                                    <div className="advertisement-dates">
                                        <div>
                                            <FaCalendarAlt />
                                            <span>
                                                Start: {formatDate(
                                                    advertisement.startDate
                                                )}
                                            </span>
                                        </div>

                                        <div>
                                            <FaCalendarAlt />
                                            <span>
                                                End: {formatDate(
                                                    advertisement.endDate
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="advertisement-card-actions">
                                        <label className="advertisement-toggle">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(
                                                    advertisement.isActive
                                                )}
                                                onChange={() =>
                                                    handleToggleStatus(
                                                        advertisement
                                                    )
                                                }
                                            />

                                            <span className="advertisement-toggle-slider" />
                                        </label>

                                        <button
                                            type="button"
                                            className="advertisement-edit-btn"
                                            onClick={() =>
                                                openEditModal(advertisement)
                                            }
                                            aria-label="Edit advertisement"
                                        >
                                            <FaEdit />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="advertisement-delete-btn"
                                            onClick={() =>
                                                handleDelete(advertisement)
                                            }
                                            aria-label="Delete advertisement"
                                        >
                                            <FaTrash />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div
                    className="advertisements-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="advertisements-modal">
                        <div className="advertisements-modal-header">
                            <div>
                                <h2>
                                    {editingAdvertisement
                                        ? "Edit Advertisement"
                                        : "Add Advertisement"}
                                </h2>

                                <p>
                                    Add promotional content for your customers.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="advertisements-modal-close"
                                onClick={closeModal}
                                disabled={isSubmitting}
                                aria-label="Close modal"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {error && (
                                <div className="advertisements-alert error">
                                    {error}
                                </div>
                            )}

                            <div className="advertisements-form-group">
                                <label htmlFor="advertisement-title">
                                    Advertisement Title *
                                </label>

                                <input
                                    id="advertisement-title"
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    placeholder="Example: Weekend Special Offer"
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="advertisements-form-group">
                                <label htmlFor="advertisement-description">
                                    Description
                                </label>

                                <textarea
                                    id="advertisement-description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Write offer details..."
                                    rows={3}
                                    maxLength={500}
                                />
                            </div>

                            <div className="advertisements-form-group">
                                <label>
                                    Advertisement Image / Video *
                                </label>

                                <div
                                    className="advertisement-upload-area"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => {
                                        if (
                                            event.key === "Enter" ||
                                            event.key === " "
                                        ) {
                                            event.preventDefault();
                                            fileInputRef.current?.click();
                                        }
                                    }}
                                >
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                                        onChange={handleFileChange}
                                        hidden
                                    />

                                    {previewUrl ? (
                                        <div className="advertisement-upload-preview">
                                            {previewIsVideo ? (
                                                <video
                                                    src={previewUrl}
                                                    muted
                                                    controls
                                                />
                                            ) : (
                                                <img
                                                    src={previewUrl}
                                                    alt="Advertisement preview"
                                                />
                                            )}
                                        </div>
                                    ) : (
                                        <div className="advertisement-upload-placeholder">
                                            <FaCloudUploadAlt />

                                            <strong>
                                                Click to upload image or video
                                            </strong>

                                            <span>
                                                JPG, PNG, WEBP, GIF, MP4, WEBM, MOV
                                            </span>

                                            <span>
                                                Maximum file size: 50 MB
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {selectedFile && (
                                    <span className="advertisement-selected-file">
                                        {selectedFile.name}
                                    </span>
                                )}

                                {editingAdvertisement && !selectedFile && (
                                    <span className="advertisement-selected-file">
                                        Leave empty to keep existing media.
                                    </span>
                                )}
                            </div>

                            <div className="advertisements-form-grid">
                                <div className="advertisements-form-group">
                                    <label htmlFor="advertisement-start-date">
                                        Start Date
                                    </label>

                                    <input
                                        id="advertisement-start-date"
                                        type="date"
                                        name="startDate"
                                        value={formData.startDate}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="advertisements-form-group">
                                    <label htmlFor="advertisement-end-date">
                                        End Date
                                    </label>

                                    <input
                                        id="advertisement-end-date"
                                        type="date"
                                        name="endDate"
                                        value={formData.endDate}
                                        min={formData.startDate || undefined}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>

                            <label className="advertisement-active-field">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleInputChange}
                                />

                                <span>Advertisement is active</span>
                            </label>

                            <div className="advertisements-modal-actions">
                                <button
                                    type="button"
                                    className="advertisements-cancel-btn"
                                    onClick={closeModal}
                                    disabled={isSubmitting}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="advertisements-primary-btn"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting
                                        ? "Saving..."
                                        : editingAdvertisement
                                            ? "Update Advertisement"
                                            : "Save Advertisement"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Advertisements;
