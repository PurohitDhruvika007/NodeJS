
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchWaitingList,
    addWaitingListEntry,
    updateWaitingListStatus
} from "../../redux/slices/waitingListSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

import "./WaitingList.css";

function WaitingList() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        waitingList,
        isLoading,
        isAdding,
        isUpdating,
        isError,
        message
    } = useSelector((state) => state.waitingList);

    const userRole = useSelector((state) => state.auth.user?.role);

    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [pageError, setPageError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [formData, setFormData] = useState({
        customerName: "",
        customerPhone: "",
        customerCount: 1
    });

    useEffect(() => {
        dispatch(fetchWaitingList());
    }, [dispatch]);

    const activeEntries = useMemo(
        () =>
            waitingList.filter((entry) =>
                ["Waiting", "Called"].includes(entry.status)
            ),
        [waitingList]
    );

    const waitingCount = activeEntries.filter(
        (entry) => entry.status === "Waiting"
    ).length;

    const calledCount = activeEntries.filter(
        (entry) => entry.status === "Called"
    ).length;

    const filteredList = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        if (!searchValue) return activeEntries;

        return activeEntries.filter((entry) =>
            [
                entry.customerName,
                entry.customerPhone,
                entry.tokenNumber,
                String(entry.queuePosition),
                entry.table?.tableNumber
            ]
                .filter(Boolean)
                .some((value) =>
                    String(value).toLowerCase().includes(searchValue)
                )
        );
    }, [activeEntries, search]);

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleAddCustomer = async (event) => {
        event.preventDefault();

        setPageError("");
        setSuccessMessage("");

        const customerName = formData.customerName.trim();
        const customerPhone = formData.customerPhone.trim();
        const customerCount = Number(formData.customerCount);

        if (!customerName || !customerPhone || !customerCount) {
            setPageError("Please fill in all required fields.");
            return;
        }

        if (!/^[0-9]{10}$/.test(customerPhone)) {
            setPageError("Enter a valid 10-digit mobile number.");
            return;
        }

        if (!Number.isInteger(customerCount) || customerCount < 1) {
            setPageError("Customer count must be a positive whole number.");
            return;
        }

        try {
            await dispatch(
                addWaitingListEntry({
                    customerName,
                    customerPhone,
                    customerCount
                })
            ).unwrap();

            setFormData({
                customerName: "",
                customerPhone: "",
                customerCount: 1
            });

            setShowForm(false);
            setSuccessMessage("Customer added to the waiting list.");

            dispatch(fetchWaitingList());
        } catch (error) {
            setPageError(
                typeof error === "string"
                    ? error
                    : "Unable to add customer to the waiting list."
            );
        }
    };

    const handleCallCustomer = async (id) => {
        setPageError("");
        setSuccessMessage("");

        try {
            await dispatch(
                updateWaitingListStatus({
                    id,
                    status: "Called"
                })
            ).unwrap();

            setSuccessMessage(
                "Customer has been called and a table is reserved."
            );

            dispatch(fetchWaitingList());
        } catch (error) {
            setPageError(
                typeof error === "string"
                    ? error
                    : "Unable to call this customer."
            );
        }
    };

    const handleCancelCustomer = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this waiting list entry?"
        );

        if (!confirmed) return;

        setPageError("");
        setSuccessMessage("");

        try {
            await dispatch(
                updateWaitingListStatus({
                    id,
                    status: "Cancelled"
                })
            ).unwrap();

            setSuccessMessage(
                "Waiting list entry cancelled successfully."
            );

            dispatch(fetchWaitingList());
        } catch (error) {
            setPageError(
                typeof error === "string"
                    ? error
                    : "Unable to cancel this entry."
            );
        }
    };

    const handleSeatCustomer = (entry) => {
        if (!entry.table?._id) {
            setPageError(
                "No reserved table found for this customer. Please refresh the waiting list."
            );
            return;
        }

        setPageError("");
        setSuccessMessage("");

        const baseRoute =
            userRole === "Manager"
                ? "/manager"
                : "/employee";

        navigate(
            `${baseRoute}/dining-sessions/open?waitingListId=${entry._id}`
        );
    };

    const handleRefresh = () => {
        setPageError("");
        setSuccessMessage("");
        dispatch(fetchWaitingList());
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className="waiting-list-page">
            <div className="waiting-list-header">
                <div>
                    <span className="waiting-list-eyebrow">
                        RESTAURANT OPERATIONS
                    </span>

                    <h1>Waiting List</h1>

                    <p>
                        Manage customer queues and table availability.
                    </p>
                </div>

                <div className="waiting-list-header-actions">
                    <button
                        type="button"
                        className="waiting-refresh-btn"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="waiting-add-btn"
                        onClick={() => {
                            setShowForm((previous) => !previous);
                            setPageError("");
                            setSuccessMessage("");
                        }}
                    >
                        {showForm ? "Close Form" : "+ Add Customer"}
                    </button>
                </div>
            </div>

            <div className="waiting-stats-grid">
                <div className="waiting-stat-card">
                    <div className="waiting-stat-icon total-icon">Q</div>
                    <div>
                        <span>Total Active Queue</span>
                        <h2>{activeEntries.length}</h2>
                    </div>
                </div>

                <div className="waiting-stat-card">
                    <div className="waiting-stat-icon waiting-icon">W</div>
                    <div>
                        <span>Waiting</span>
                        <h2>{waitingCount}</h2>
                    </div>
                </div>

                <div className="waiting-stat-card">
                    <div className="waiting-stat-icon called-icon">C</div>
                    <div>
                        <span>Called</span>
                        <h2>{calledCount}</h2>
                    </div>
                </div>
            </div>

            {pageError && (
                <div className="waiting-alert waiting-alert-error">
                    {pageError}
                </div>
            )}

            {successMessage && (
                <div className="waiting-alert waiting-alert-success">
                    {successMessage}
                </div>
            )}

            {isError && message && !pageError && (
                <div className="waiting-alert waiting-alert-error">
                    {message}
                </div>
            )}

            {showForm && (
                <div className="waiting-form-card">
                    <div className="waiting-form-heading">
                        <div>
                            <h2>Add Customer to Queue</h2>
                            <p>
                                Enter customer details to create a queue entry.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleAddCustomer}>
                        <div className="waiting-form-grid">
                            <div className="waiting-form-group">
                                <label htmlFor="customerName">
                                    Customer Name
                                </label>

                                <input
                                    id="customerName"
                                    type="text"
                                    name="customerName"
                                    placeholder="Enter customer name"
                                    value={formData.customerName}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="waiting-form-group">
                                <label htmlFor="customerPhone">
                                    Mobile Number
                                </label>

                                <input
                                    id="customerPhone"
                                    type="tel"
                                    name="customerPhone"
                                    placeholder="10-digit mobile number"
                                    value={formData.customerPhone}
                                    onChange={handleInputChange}
                                    maxLength={10}
                                    required
                                />
                            </div>

                            <div className="waiting-form-group">
                                <label htmlFor="customerCount">
                                    Number of Customers
                                </label>

                                <input
                                    id="customerCount"
                                    type="number"
                                    name="customerCount"
                                    min="1"
                                    step="1"
                                    value={formData.customerCount}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="waiting-form-actions">
                            <button
                                type="button"
                                className="waiting-cancel-btn"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="waiting-submit-btn"
                                disabled={isAdding}
                            >
                                {isAdding
                                    ? "Adding..."
                                    : "Add to Waiting List"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="waiting-list-content">
                <div className="waiting-list-toolbar">
                    <div>
                        <h2>Customer Queue</h2>
                        <p>Customers are displayed in queue order.</p>
                    </div>

                    <div className="waiting-search">
                        <input
                            type="search"
                            placeholder="Search name, phone or token..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                </div>

                {isLoading && waitingList.length === 0 ? (
                    <Loader />
                ) : filteredList.length === 0 ? (
                    <EmptyState
                        title="No waiting customers"
                        message={
                            search
                                ? "No customers match your search."
                                : "There are currently no active waiting list entries."
                        }
                    />
                ) : (
                    <div className="waiting-table-wrapper">
                        <table className="waiting-table">
                            <thead>
                                <tr>
                                    <th>Queue</th>
                                    <th>Token</th>
                                    <th>Customer</th>
                                    <th>Party Size</th>
                                    <th>Table</th>
                                    <th>Added At</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredList.map((entry) => (
                                    <tr key={entry._id}>
                                        <td>
                                            <span className="waiting-queue-number">
                                                #{entry.queuePosition}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="waiting-token">
                                                {entry.tokenNumber}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="waiting-customer">
                                                <strong>
                                                    {entry.customerName}
                                                </strong>
                                                <span>
                                                    {entry.customerPhone}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            {entry.customerCount}{" "}
                                            {entry.customerCount === 1
                                                ? "Person"
                                                : "People"}
                                        </td>

                                        <td>
                                            {entry.table?.tableNumber
                                                ? `Table ${entry.table.tableNumber}`
                                                : "—"}
                                        </td>

                                        <td>{formatDate(entry.createdAt)}</td>

                                        <td>
                                            <span
                                                className={`waiting-status-badge ${entry.status === "Called"
                                                        ? "status-called"
                                                        : "status-waiting"
                                                    }`}
                                            >
                                                {entry.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="waiting-row-actions">
                                                {entry.status === "Waiting" && (
                                                    <button
                                                        type="button"
                                                        className="waiting-call-btn"
                                                        onClick={() =>
                                                            handleCallCustomer(entry._id)
                                                        }
                                                        disabled={isUpdating}
                                                    >
                                                        Call
                                                    </button>
                                                )}

                                                {entry.status === "Called" && (
                                                    <button
                                                        type="button"
                                                        className="waiting-seat-btn"
                                                        onClick={() =>
                                                            handleSeatCustomer(entry)
                                                        }
                                                    >
                                                        Seat Customer
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    className="waiting-row-cancel-btn"
                                                    onClick={() =>
                                                        handleCancelCustomer(entry._id)
                                                    }
                                                    disabled={isUpdating}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default WaitingList;
