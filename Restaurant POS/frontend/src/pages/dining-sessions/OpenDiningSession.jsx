
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";

import {
    FaArrowLeft,
    FaChair,
    FaUsers,
    FaPhone,
    FaUser,
    FaSave
} from "react-icons/fa";

import { fetchTables } from "../../redux/slices/tableSlice";
import { openSession } from "../../redux/slices/diningSessionSlice";
import { fetchWaitingList } from "../../redux/slices/waitingListSlice";

import Loader from "../../components/common/Loader";

import "./OpenDiningSession.css";

const initialForm = {
    tableId: "",
    customerCount: "1",
    customerName: "",
    customerPhone: ""
};

function OpenDiningSession() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const queryParams = new URLSearchParams(location.search);
    const waitingListId = queryParams.get("waitingListId");

    const { tables, isLoading: tablesLoading } = useSelector(
        (state) => state.tables
    );

    const { isLoading: sessionLoading } = useSelector(
        (state) => state.diningSessions
    );

    const {
        waitingList,
        isLoading: waitingListLoading
    } = useSelector((state) => state.waitingList);

    const [formData, setFormData] = useState(initialForm);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState("");

    const waitingEntry = waitingList.find(
        (entry) => entry._id === waitingListId
    );

    const availableTables = tables.filter(
        (table) =>
            table.status === "Available" &&
            table.isActive !== false &&
            !table.currentSession
    );

    const selectedTable = availableTables.find(
        (table) => table._id === formData.tableId
    );

    useEffect(() => {
        if (waitingListId) {
            dispatch(fetchWaitingList());
        } else {
            dispatch(fetchTables({ status: "Available" }));
        }
    }, [dispatch, waitingListId]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: ""
        }));

        setSubmitError("");
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.tableId) {
            newErrors.tableId = "Please select an available table.";
        }

        if (
            !formData.customerCount ||
            !Number.isInteger(Number(formData.customerCount)) ||
            Number(formData.customerCount) < 1
        ) {
            newErrors.customerCount = "Enter a valid customer count.";
        } else if (
            selectedTable &&
            Number(formData.customerCount) > selectedTable.capacity
        ) {
            newErrors.customerCount =
                `This table can accommodate only ${selectedTable.capacity} customers.`;
        }

        if (formData.customerPhone.trim()) {
            const phone = formData.customerPhone.trim();

            if (!/^[0-9]{10}$/.test(phone)) {
                newErrors.customerPhone =
                    "Enter a valid 10-digit phone number.";
            }
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError("");

        let sessionData;

        if (waitingListId) {
            if (!waitingEntry) {
                setSubmitError(
                    "Waiting list customer not found. Please refresh the page."
                );
                return;
            }

            if (waitingEntry.status !== "Called") {
                setSubmitError(
                    "This customer has not been called or is no longer eligible for seating."
                );
                return;
            }

            const reservedTableId = waitingEntry.table?._id;

            if (!reservedTableId) {
                setSubmitError(
                    "No reserved table was found for this customer."
                );
                return;
            }

            // Send BOTH IDs required by the backend.
            sessionData = {
                tableId: reservedTableId,
                waitingListId
            };
        } else {
            if (!validateForm()) {
                return;
            }

            sessionData = {
                tableId: formData.tableId,
                customerCount: Number(formData.customerCount),
                customerName: formData.customerName.trim(),
                customerPhone: formData.customerPhone.trim()
            };
        }

        try {
            await dispatch(openSession(sessionData)).unwrap();

            navigate(
                window.location.pathname.startsWith("/manager")
                    ? "/manager/dining-sessions"
                    : "/employee/dining-sessions"
            );
        } catch (error) {
            setSubmitError(
                typeof error === "string"
                    ? error
                    : error?.message || "Unable to open dining session. Please try again."
            );

            if (!waitingListId) {
                dispatch(fetchTables({ status: "Available" }));
            } else {
                dispatch(fetchWaitingList());
            }
        }
    };

    const handleCancel = () => {
        navigate(-1);
    };

    if (waitingListId && waitingListLoading && !waitingEntry) {
        return <Loader />;
    }

    if (waitingListId && !waitingListLoading && !waitingEntry) {
        return (
            <div className="open-session-page">
                <div className="open-session-card">
                    <div className="open-session-error">
                        Waiting list customer not found.
                    </div>

                    <button
                        type="button"
                        className="open-session-cancel-btn"
                        onClick={handleCancel}
                    >
                        <FaArrowLeft /> Back
                    </button>
                </div>
            </div>
        );
    }

    if (waitingListId && waitingEntry?.status !== "Called") {
        return (
            <div className="open-session-page">
                <div className="open-session-card">
                    <div className="open-session-error">
                        This customer is not currently in Called status.
                    </div>

                    <button
                        type="button"
                        className="open-session-cancel-btn"
                        onClick={handleCancel}
                    >
                        <FaArrowLeft /> Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="open-session-page">
            <div className="open-session-header">
                <div>
                    <button
                        type="button"
                        className="open-session-back"
                        onClick={handleCancel}
                    >
                        <FaArrowLeft />
                        <span>Back to Dining Sessions</span>
                    </button>

                    <h1>Open Dining Session</h1>

                    <p>
                        {waitingListId
                            ? "Seat the called customer at their reserved table."
                            : "Assign an available table and register the customers."}
                    </p>
                </div>
            </div>

            <div className="open-session-card">
                <div className="open-session-card-heading">
                    <div className="open-session-heading-icon">
                        <FaChair />
                    </div>

                    <div>
                        <h2>Session Information</h2>
                        <p>Review customer and table details.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    {submitError && (
                        <div className="open-session-error">
                            {submitError}
                        </div>
                    )}

                    {waitingListId ? (
                        <div className="open-session-form-grid">
                            <div className="open-session-selected-table full-width">
                                <div className="open-session-selected-icon">
                                    <FaChair />
                                </div>

                                <div>
                                    <strong>
                                        Table {waitingEntry.table?.tableNumber || "—"}
                                    </strong>

                                    <span>
                                        {waitingEntry.table?.name || "Reserved Table"}
                                    </span>
                                </div>

                                <div className="open-session-capacity">
                                    <FaUsers />
                                    <strong>
                                        {waitingEntry.table?.capacity || "—"}
                                    </strong>
                                    <span>Seats</span>
                                </div>
                            </div>

                            <div className="open-session-form-group">
                                <label>Customer Name</label>

                                <div className="open-session-input-wrapper">
                                    <FaUser />
                                    <input
                                        type="text"
                                        value={waitingEntry.customerName}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="open-session-form-group">
                                <label>Customer Phone</label>

                                <div className="open-session-input-wrapper">
                                    <FaPhone />
                                    <input
                                        type="tel"
                                        value={waitingEntry.customerPhone}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="open-session-form-group full-width">
                                <label>Number of Customers</label>

                                <input
                                    type="number"
                                    value={waitingEntry.customerCount}
                                    readOnly
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="open-session-form-grid">
                            <div className="open-session-form-group full-width">
                                <label htmlFor="tableId">
                                    Select Available Table <span>*</span>
                                </label>

                                <select
                                    id="tableId"
                                    name="tableId"
                                    value={formData.tableId}
                                    onChange={handleChange}
                                    disabled={tablesLoading || sessionLoading}
                                    required
                                >
                                    <option value="">
                                        {tablesLoading
                                            ? "Loading available tables..."
                                            : "Select a table"}
                                    </option>

                                    {availableTables.map((table) => (
                                        <option
                                            key={table._id}
                                            value={table._id}
                                        >
                                            Table {table.tableNumber}
                                            {table.name ? ` - ${table.name}` : ""}
                                            {" "}({table.capacity} seats)
                                        </option>
                                    ))}
                                </select>

                                {errors.tableId && (
                                    <small>{errors.tableId}</small>
                                )}

                                {!tablesLoading && availableTables.length === 0 && (
                                    <small>
                                        No available tables found. Please check
                                        the Tables page.
                                    </small>
                                )}
                            </div>

                            {selectedTable && (
                                <div className="open-session-selected-table full-width">
                                    <div className="open-session-selected-icon">
                                        <FaChair />
                                    </div>

                                    <div>
                                        <strong>
                                            Table {selectedTable.tableNumber}
                                        </strong>

                                        <span>
                                            {selectedTable.name || "Restaurant Table"}
                                            {" "} · {selectedTable.section || "Main Hall"}
                                        </span>
                                    </div>

                                    <div className="open-session-capacity">
                                        <FaUsers />
                                        <strong>{selectedTable.capacity}</strong>
                                        <span>Seats</span>
                                    </div>
                                </div>
                            )}

                            <div className="open-session-form-group">
                                <label htmlFor="customerCount">
                                    Number of Customers <span>*</span>
                                </label>

                                <input
                                    id="customerCount"
                                    type="number"
                                    name="customerCount"
                                    min="1"
                                    max={selectedTable?.capacity || undefined}
                                    step="1"
                                    value={formData.customerCount}
                                    onChange={handleChange}
                                    placeholder="Enter customer count"
                                    required
                                />

                                {errors.customerCount && (
                                    <small>{errors.customerCount}</small>
                                )}
                            </div>

                            <div className="open-session-form-group">
                                <label htmlFor="customerName">
                                    Customer Name
                                </label>

                                <div className="open-session-input-wrapper">
                                    <FaUser />

                                    <input
                                        id="customerName"
                                        type="text"
                                        name="customerName"
                                        value={formData.customerName}
                                        onChange={handleChange}
                                        placeholder="Enter customer name"
                                        maxLength={80}
                                    />
                                </div>
                            </div>

                            <div className="open-session-form-group full-width">
                                <label htmlFor="customerPhone">
                                    Customer Phone
                                </label>

                                <div className="open-session-input-wrapper">
                                    <FaPhone />

                                    <input
                                        id="customerPhone"
                                        type="tel"
                                        name="customerPhone"
                                        value={formData.customerPhone}
                                        onChange={handleChange}
                                        placeholder="Enter 10-digit phone number"
                                        maxLength={10}
                                    />
                                </div>

                                {errors.customerPhone && (
                                    <small>{errors.customerPhone}</small>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="open-session-note">
                        <strong>Note:</strong> Opening a dining session will
                        mark the selected table as Occupied.
                    </div>

                    <div className="open-session-actions">
                        <button
                            type="button"
                            className="open-session-cancel-btn"
                            onClick={handleCancel}
                            disabled={sessionLoading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="open-session-submit-btn"
                            disabled={
                                sessionLoading ||
                                (waitingListId
                                    ? waitingListLoading ||
                                    !waitingEntry?.table?._id
                                    : tablesLoading || availableTables.length === 0)
                            }
                        >
                            <FaSave />
                            {sessionLoading
                                ? "Opening Session..."
                                : "Open Session"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default OpenDiningSession;
