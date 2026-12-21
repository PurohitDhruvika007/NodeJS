
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Plus, Search, Edit, Trash2, RefreshCw } from "lucide-react";

import {
    fetchSubscriptionPlans,
    createSubscriptionPlan,
    updateSubscriptionPlan,
    deleteSubscriptionPlan,
    clearSubscriptionError,
    clearSubscriptionMessage
} from "../../redux/slices/subscriptionSlice";

import "./SubscriptionPlans.css";

const initialForm = {
    name: "",
    description: "",
    price: "",
    duration: "Monthly",
    features: "",
    isActive: true
};

const SubscriptionPlans = () => {
    const dispatch = useDispatch();

    const {
        plans,
        isLoading,
        isSubmitting,
        error,
        message
    } = useSelector((state) => state.subscriptions);

    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        dispatch(fetchSubscriptionPlans());
    }, [dispatch]);

    const filteredPlans = (Array.isArray(plans) ? plans : []).filter((plan) =>
        `${plan.name || ""} ${plan.description || ""}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const openAddModal = () => {
        dispatch(clearSubscriptionError());
        dispatch(clearSubscriptionMessage());
        setEditingPlan(null);
        setForm(initialForm);
        setShowModal(true);
    };

    const openEditModal = (plan) => {
        dispatch(clearSubscriptionError());
        dispatch(clearSubscriptionMessage());

        setEditingPlan(plan);

        setForm({
            name: plan.name || "",
            description: plan.description || "",
            price: plan.price ?? "",
            duration: plan.duration || "Monthly",
            features: Array.isArray(plan.features)
                ? plan.features.join("\n")
                : "",
            isActive: plan.isActive ?? true
        });

        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingPlan(null);
        setForm(initialForm);
        dispatch(clearSubscriptionError());
        dispatch(clearSubscriptionMessage());
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            price: Number(form.price),
            duration: form.duration,
            features: form.features
                .split("\n")
                .map((feature) => feature.trim())
                .filter(Boolean),
            isActive: form.isActive
        };

        const action = editingPlan
            ? updateSubscriptionPlan({
                id: editingPlan._id,
                data: payload
            })
            : createSubscriptionPlan(payload);

        const result = await dispatch(action);

        if (result.meta.requestStatus === "fulfilled") {
            closeModal();
            dispatch(fetchSubscriptionPlans());
        }
    };

    const handleDelete = async (plan) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${plan.name}" plan?`
        );

        if (!confirmed) return;

        const result = await dispatch(deleteSubscriptionPlan(plan._id));

        if (result.meta.requestStatus === "fulfilled") {
            dispatch(fetchSubscriptionPlans());
        }
    };

    const formatPrice = (price) => {
        return `₹${Number(price || 0).toLocaleString("en-IN")}`;
    };

    return (
        <div className="sa-plans-page">
            <div className="sa-plans-heading">
                <div>
                    <h1>Subscription Plans</h1>
                    <p>Manage pricing plans offered to restaurants.</p>
                </div>

                <button
                    className="sa-primary-btn"
                    onClick={openAddModal}
                >
                    <Plus size={18} />
                    Add New Plan
                </button>
            </div>

            <div className="sa-plans-toolbar">
                <div className="sa-plans-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search subscription plans..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <button
                    className="sa-refresh-btn"
                    onClick={() => dispatch(fetchSubscriptionPlans())}
                    disabled={isLoading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="sa-plans-alert sa-plans-error">
                    {typeof error === "string"
                        ? error
                        : error.message || "Something went wrong."}
                </div>
            )}

            {message && (
                <div className="sa-plans-alert sa-plans-success">
                    {message}
                </div>
            )}

            {isLoading ? (
                <div className="sa-plans-loading">Loading subscription plans...</div>
            ) : filteredPlans.length === 0 ? (
                <div className="sa-plans-empty">
                    <h3>No subscription plans found</h3>
                    <p>Add a plan to get started.</p>
                </div>
            ) : (
                <div className="sa-plans-grid">
                    {filteredPlans.map((plan) => (
                        <div className="sa-plan-card" key={plan._id}>
                            <div className="sa-plan-card-top">
                                <div>
                                    <h3>{plan.name}</h3>
                                    <span
                                        className={`sa-plan-status ${plan.isActive
                                            ? "active"
                                            : "inactive"
                                            }`}
                                    >
                                        {plan.isActive ? "Active" : "Inactive"}
                                    </span>
                                </div>

                                <div className="sa-plan-actions">
                                    <button
                                        title="Edit plan"
                                        onClick={() => openEditModal(plan)}
                                    >
                                        <Edit size={17} />
                                    </button>

                                    <button
                                        title="Delete plan"
                                        className="delete"
                                        onClick={() => handleDelete(plan)}
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            </div>

                            <div className="sa-plan-price">
                                {formatPrice(plan.price)}
                                <span> / {plan.duration || "Monthly"}</span>
                            </div>

                            <p className="sa-plan-description">
                                {plan.description || "No description available."}
                            </p>

                            <div className="sa-plan-features">
                                <h4>Features</h4>

                                {Array.isArray(plan.features) &&
                                    plan.features.length > 0 ? (
                                    <ul>
                                        {plan.features.map((feature, index) => (
                                            <li key={`${plan._id}-${index}`}>
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p>No features added.</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div
                    className="sa-plan-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) closeModal();
                    }}
                >
                    <div className="sa-plan-modal">
                        <div className="sa-plan-modal-header">
                            <div>
                                <h2>
                                    {editingPlan
                                        ? "Edit Subscription Plan"
                                        : "Create Subscription Plan"}
                                </h2>
                                <p>Enter the subscription plan details.</p>
                            </div>

                            <button
                                className="sa-plan-modal-close"
                                onClick={closeModal}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="sa-plan-form-group">
                                <label>Plan Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Enter plan name"
                                    required
                                    minLength={2}
                                    maxLength={100}
                                />
                            </div>

                            <div className="sa-plan-form-group">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Enter plan description"
                                    rows={3}
                                />
                            </div>

                            <div className="sa-plan-form-row">
                                <div className="sa-plan-form-group">
                                    <label>Price (₹)</label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={form.price}
                                        onChange={handleChange}
                                        placeholder="Enter price"
                                        min="0"
                                        required
                                    />
                                </div>

                                <div className="sa-plan-form-group">
                                    <label>Duration</label>
                                    <select
                                        name="duration"
                                        value={form.duration}
                                        onChange={handleChange}
                                    >
                                        <option value="Monthly">Monthly</option>
                                        <option value="Yearly">Yearly</option>
                                        <option value="Lifetime">Lifetime</option>
                                    </select>
                                </div>
                            </div>

                            <div className="sa-plan-form-group">
                                <label>Features</label>
                                <textarea
                                    name="features"
                                    value={form.features}
                                    onChange={handleChange}
                                    placeholder={"One feature per line"}
                                    rows={5}
                                />
                                <small>Enter each feature on a new line.</small>
                            </div>

                            <label className="sa-plan-checkbox">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={form.isActive}
                                    onChange={handleChange}
                                />
                                Active Plan
                            </label>

                            <div className="sa-plan-modal-footer">
                                <button
                                    type="button"
                                    className="sa-secondary-btn"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="sa-primary-btn"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting
                                        ? "Saving..."
                                        : editingPlan
                                            ? "Update Plan"
                                            : "Create Plan"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SubscriptionPlans;
