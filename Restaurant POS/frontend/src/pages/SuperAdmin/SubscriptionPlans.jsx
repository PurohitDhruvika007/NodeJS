
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    Plus,
    Search,
    Edit,
    Trash2,
    RefreshCw,
    ChevronDown,
    ChevronUp,
    X,
    Check,
    ArrowRight
} from "lucide-react";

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
    durationMonths: "1",
    trialDays: "0",
    maxUsers: "0",
    features: "",
    isTrialPlan: false,
    isActive: true
};

const commonFeatures = [
    "Restaurant Dashboard",
    "Order & Table Management",
    "Billing & Invoice Generation",
    "Kitchen Order Management",
    "Online Customer Ordering",
    "Payment Management",
    "Customer Display",
    "Waiting List Management",
    "Sales Reports",
    "Staff & Employee Management"
];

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
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [expandedPlans, setExpandedPlans] = useState([]);
    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        dispatch(fetchSubscriptionPlans());
    }, [dispatch]);

    const formatPrice = (price, currency = "INR") => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            maximumFractionDigits: 0
        }).format(Number(price || 0));
    };

    const getDurationLabel = (months) => {
        const duration = Number(months || 0);

        if (duration === 0) return "Lifetime";
        if (duration === 1) return "1 Month";
        if (duration === 12) return "12 Months";

        return `${duration} Months`;
    };

    const getFeatures = (plan) => {
        return Array.isArray(plan.features) && plan.features.length
            ? plan.features
            : commonFeatures;
    };

    const visiblePlans = (Array.isArray(plans) ? plans : [])
        .filter((plan) => !plan.isTrialPlan)
        .filter((plan) => !(plan.name || "").toLowerCase().includes("trial"))
        .sort((a, b) => {
            return (
                Number(a.durationMonths || 0) -
                Number(b.durationMonths || 0)
            );
        });

    const filteredPlans = visiblePlans.filter((plan) => {
        const searchText = search.toLowerCase();

        return (
            `${plan.name || ""} ${plan.description || ""}`
                .toLowerCase()
                .includes(searchText)
        );
    });

    const getPlanLabel = (plan) => {
        const duration = Number(plan.durationMonths || 0);

        if (duration === 6) return "Most Popular";
        if (duration === 12) return "Best Value";

        return "";
    };

    const toggleFeatures = (id) => {
        setExpandedPlans((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );
    };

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
            durationMonths: String(plan.durationMonths ?? 1),
            trialDays: String(plan.trialDays ?? 0),
            maxUsers: String(plan.maxUsers ?? 0),
            features: Array.isArray(plan.features)
                ? plan.features.join("\n")
                : "",
            isTrialPlan: plan.isTrialPlan ?? false,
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

        dispatch(clearSubscriptionError());

        if (!form.name.trim()) return;

        if (form.price === "" || Number(form.price) < 0) return;

        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            price: Number(form.price),
            durationMonths: Number(form.durationMonths),
            trialDays: Number(form.trialDays || 0),
            currency: "INR",
            maxUsers: Number(form.maxUsers || 0),
            features: form.features
                .split("\n")
                .map((feature) => feature.trim())
                .filter(Boolean),
            isTrialPlan: form.isTrialPlan,
            isActive: form.isActive
        };

        const action = editingPlan
            ? updateSubscriptionPlan({
                id: editingPlan._id,
                planData: payload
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

        const result = await dispatch(
            deleteSubscriptionPlan(plan._id)
        );

        if (result.meta.requestStatus === "fulfilled") {
            dispatch(fetchSubscriptionPlans());
        }
    };

    return (
        <div className="sa-plans-page">
            <div className="sa-plans-heading">
                <div>
                    <h1>Subscription Plans</h1>
                    <p>Manage pricing plans offered to restaurants.</p>
                </div>

                <button
                    type="button"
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
                    type="button"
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
                <div className="sa-plans-loading">
                    Loading subscription plans...
                </div>
            ) : filteredPlans.length === 0 ? (
                <div className="sa-plans-empty">
                    <h3>No subscription plans found</h3>
                    <p>Check your search or add a subscription plan.</p>
                </div>
            ) : (
                <div className="sa-plans-grid">
                    {filteredPlans.map((plan) => {
                        const features = getFeatures(plan);
                        const isExpanded = expandedPlans.includes(plan._id);
                        const label = getPlanLabel(plan);

                        return (
                            <div
                                className={`sa-plan-card ${label ? "featured" : ""}`}
                                key={plan._id}
                            >
                                {label && (
                                    <div
                                        className={`sa-plan-ribbon ${label === "Best Value"
                                                ? "best-value"
                                                : ""
                                            }`}
                                    >
                                        {label}
                                    </div>
                                )}

                                <div className="sa-plan-card-top">
                                    <div>
                                        {Number(plan.trialDays) > 0 && (
                                            <span className="sa-plan-trial-badge">
                                                {plan.trialDays} DAYS FREE TRIAL
                                            </span>
                                        )}

                                        <h3>{plan.name}</h3>
                                    </div>

                                    <div className="sa-plan-actions">
                                        <button
                                            type="button"
                                            title="Edit plan"
                                            onClick={() => openEditModal(plan)}
                                        >
                                            <Edit size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            title="Delete plan"
                                            className="delete"
                                            onClick={() => handleDelete(plan)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="sa-plan-price">
                                    {formatPrice(plan.price, plan.currency)}
                                </div>

                                <div className="sa-plan-duration">
                                    for {getDurationLabel(plan.durationMonths)}
                                </div>

                                <p className="sa-plan-description">
                                    {plan.description ||
                                        "Everything you need to manage your restaurant."}
                                </p>

                                <div className="sa-plan-short-features">
                                    <h4>What's included</h4>

                                    {features.slice(0, 3).map((feature, index) => (
                                        <div
                                            className="sa-plan-feature-item"
                                            key={`${plan._id}-${index}`}
                                        >
                                            <Check size={15} />
                                            <span>{feature}</span>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    className="sa-plan-learn-btn"
                                    onClick={() => setSelectedPlan(plan)}
                                >
                                    Learn More
                                    <ArrowRight size={15} />
                                </button>

                                <button
                                    type="button"
                                    className="sa-plan-see-features"
                                    onClick={() => toggleFeatures(plan._id)}
                                >
                                    {isExpanded
                                        ? "Hide Features"
                                        : "See All Features"}

                                    {isExpanded
                                        ? <ChevronUp size={16} />
                                        : <ChevronDown size={16} />}
                                </button>

                                {isExpanded && (
                                    <div className="sa-plan-expanded-features">
                                        {features.map((feature, index) => (
                                            <div
                                                className="sa-plan-feature-item"
                                                key={`${plan._id}-all-${index}`}
                                            >
                                                <Check size={15} />
                                                <span>{feature}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="sa-plan-card-footer">
                                    <span className={
                                        plan.isActive ? "active" : "inactive"
                                    }>
                                        {plan.isActive
                                            ? "Active Plan"
                                            : "Inactive Plan"}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {selectedPlan && (
                <div
                    className="sa-plan-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setSelectedPlan(null);
                        }
                    }}
                >
                    <div className="sa-plan-details-modal">
                        <div className="sa-plan-modal-header">
                            <div>
                                {Number(selectedPlan.trialDays) > 0 && (
                                    <span className="sa-plan-trial-badge">
                                        {selectedPlan.trialDays} DAYS FREE TRIAL
                                    </span>
                                )}

                                <h2>{selectedPlan.name}</h2>

                                <p>
                                    {selectedPlan.description ||
                                        "Your complete restaurant management solution."}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="sa-plan-modal-close"
                                onClick={() => setSelectedPlan(null)}
                                aria-label="Close details"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="sa-plan-detail-price">
                            <span>Subscription Price</span>

                            <strong>
                                {formatPrice(
                                    selectedPlan.price,
                                    selectedPlan.currency
                                )}
                            </strong>

                            <small>
                                for {getDurationLabel(
                                    selectedPlan.durationMonths
                                )}
                            </small>
                        </div>

                        {Number(selectedPlan.trialDays) > 0 && (
                            <div className="sa-plan-trial-info">
                                <Check size={17} />

                                <div>
                                    <strong>
                                        {selectedPlan.trialDays} days free to get started
                                    </strong>

                                    <p>
                                        The subscription price applies after
                                        the free trial period.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="sa-plan-detail-features">
                            <h3>Everything included in this plan</h3>

                            {getFeatures(selectedPlan).map((feature, index) => (
                                <div
                                    className="sa-plan-feature-item"
                                    key={`detail-${index}`}
                                >
                                    <Check size={15} />
                                    <span>{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="sa-plan-detail-footer">
                            <span className={
                                selectedPlan.isActive ? "active" : "inactive"
                            }>
                                {selectedPlan.isActive
                                    ? "Available Plan"
                                    : "Currently Inactive"}
                            </span>

                            <button
                                type="button"
                                className="sa-primary-btn"
                                onClick={() => setSelectedPlan(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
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
                                type="button"
                                className="sa-plan-modal-close"
                                onClick={closeModal}
                            >
                                <X size={18} />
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
                                        name="durationMonths"
                                        value={form.durationMonths}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="1">1 Month</option>
                                        <option value="3">3 Months</option>
                                        <option value="6">6 Months</option>
                                        <option value="12">12 Months</option>
                                        <option value="0">Lifetime</option>
                                    </select>
                                </div>
                            </div>

                            <div className="sa-plan-form-row">
                                <div className="sa-plan-form-group">
                                    <label>Free Trial Days</label>

                                    <input
                                        type="number"
                                        name="trialDays"
                                        value={form.trialDays}
                                        onChange={handleChange}
                                        min="0"
                                    />
                                </div>

                                <div className="sa-plan-form-group">
                                    <label>Maximum Users (0 = Unlimited)</label>

                                    <input
                                        type="number"
                                        name="maxUsers"
                                        value={form.maxUsers}
                                        onChange={handleChange}
                                        min="0"
                                    />
                                </div>
                            </div>

                            <div className="sa-plan-form-group">
                                <label>Features</label>

                                <textarea
                                    name="features"
                                    value={form.features}
                                    onChange={handleChange}
                                    placeholder="One feature per line"
                                    rows={5}
                                />

                                <small>Enter each feature on a new line.</small>
                            </div>

                            <label className="sa-plan-checkbox">
                                <input
                                    type="checkbox"
                                    name="isTrialPlan"
                                    checked={form.isTrialPlan}
                                    onChange={handleChange}
                                />
                                This is a free trial plan
                            </label>

                            <label className="sa-plan-checkbox">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={form.isActive}
                                    onChange={handleChange}
                                />
                                Active Plan
                            </label>

                            {error && (
                                <div className="sa-plans-alert sa-plans-error">
                                    {typeof error === "string"
                                        ? error
                                        : error.message || "Unable to save plan."}
                                </div>
                            )}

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
