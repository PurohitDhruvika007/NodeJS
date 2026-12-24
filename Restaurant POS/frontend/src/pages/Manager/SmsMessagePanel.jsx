
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./SmsMessagePanel.css";

const SmsMessagePanel = () => {
    const [customers, setCustomers] = useState([]);
    const [history, setHistory] = useState([]);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    });

    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("compose");
    const [selectedPhones, setSelectedPhones] = useState([]);
    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const eligibleCustomers = useMemo(
        () =>
            customers.filter(
                (customer) =>
                    customer.consentStatus === "Opted In" &&
                    customer.customerPhone
            ),
        [customers]
    );

    const selectedCount = selectedPhones.length;

    const fetchCustomers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/sms/customers", {
                params: {
                    page: pagination.page,
                    limit: pagination.limit,
                    search: search.trim()
                }
            });

            const result = response.data?.data || {};

            const fetchedCustomers = Array.isArray(result.customers)
                ? result.customers
                : [];

            setCustomers(fetchedCustomers);

            setPagination((previous) => ({
                ...previous,
                ...(result.pagination || {})
            }));

            const availablePhones = fetchedCustomers
                .filter(
                    (customer) =>
                        customer.consentStatus === "Opted In"
                )
                .map((customer) => customer.customerPhone);

            setSelectedPhones((previous) =>
                previous.filter((phone) =>
                    availablePhones.includes(phone)
                )
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load customers. Please try again."
            );

            setCustomers([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, search]);

    const fetchHistory = useCallback(async () => {
        try {
            setHistoryLoading(true);
            setError("");

            const response = await api.get("/sms/history", {
                params: {
                    page: 1,
                    limit: 20
                }
            });

            const result = response.data?.data || {};

            setHistory(
                Array.isArray(result.campaigns)
                    ? result.campaigns
                    : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load SMS campaign history."
            );
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCustomers();
        }, 350);

        return () => clearTimeout(timer);
    }, [fetchCustomers]);

    const handleHistoryTab = () => {
        setActiveTab("history");
        fetchHistory();
    };

    const handleComposeTab = () => {
        setActiveTab("compose");
        setError("");
        setSuccess("");
    };

    const toggleCustomer = (phone) => {
        setSelectedPhones((previous) =>
            previous.includes(phone)
                ? previous.filter((item) => item !== phone)
                : [...previous, phone]
        );
    };

    const toggleSelectAll = () => {
        const eligiblePhones = eligibleCustomers.map(
            (customer) => customer.customerPhone
        );

        const allSelected =
            eligiblePhones.length > 0 &&
            eligiblePhones.every((phone) =>
                selectedPhones.includes(phone)
            );

        if (allSelected) {
            setSelectedPhones((previous) =>
                previous.filter(
                    (phone) => !eligiblePhones.includes(phone)
                )
            );
        } else {
            setSelectedPhones((previous) =>
                [...new Set([...previous, ...eligiblePhones])]
            );
        }
    };

    const allEligibleSelected =
        eligibleCustomers.length > 0 &&
        eligibleCustomers.every((customer) =>
            selectedPhones.includes(customer.customerPhone)
        );

    const handleSendSms = async () => {
        setError("");
        setSuccess("");

        if (selectedPhones.length === 0) {
            setError(
                "Please select at least one opted-in customer."
            );
            return;
        }

        if (!message.trim()) {
            setError("Please enter your SMS message.");
            return;
        }

        if (message.trim().length > 1000) {
            setError(
                "SMS message cannot exceed 1000 characters."
            );
            return;
        }

        const confirmed = window.confirm(
            `Send this SMS to ${selectedPhones.length} selected customer(s)?`
        );

        if (!confirmed) return;

        try {
            setSending(true);

            const response = await api.post("/sms/send", {
                message: message.trim(),
                customerPhones: selectedPhones
            });

            const result = response.data?.data || {};

            setSuccess(
                `Campaign accepted. ${result.acceptedCount ?? 0
                } recipient(s) accepted by the SMS provider. This does not confirm delivery.`
            );

            setMessage("");
            setSelectedPhones([]);

            await fetchHistory();
            setActiveTab("history");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "SMS campaign could not be sent. Please try again."
            );
        } finally {
            setSending(false);
        }
    };

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "—"
            : date.toLocaleString("en-IN");
    };

    return (
        <div className="sms-panel">
            <div className="sms-panel-header">
                <div>
                    <h1>SMS Message Panel</h1>
                    <p>
                        Send promotional SMS to customers who have opted in.
                    </p>
                </div>
            </div>

            <div className="sms-tabs">
                <button
                    type="button"
                    className={
                        activeTab === "compose" ? "active" : ""
                    }
                    onClick={handleComposeTab}
                >
                    Compose Message
                </button>

                <button
                    type="button"
                    className={
                        activeTab === "history" ? "active" : ""
                    }
                    onClick={handleHistoryTab}
                >
                    Campaign History
                </button>
            </div>

            {error && (
                <div className="sms-alert sms-alert-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="sms-alert sms-alert-success">
                    {success}
                </div>
            )}

            {activeTab === "compose" ? (
                <>
                    <div className="sms-stats">
                        <div className="sms-stat-card">
                            <span>
                                Total Customers on This Page
                            </span>
                            <strong>{customers.length}</strong>
                        </div>

                        <div className="sms-stat-card">
                            <span>
                                Opted-In Customers on This Page
                            </span>
                            <strong>{eligibleCustomers.length}</strong>
                        </div>

                        <div className="sms-stat-card">
                            <span>Selected Recipients</span>
                            <strong>{selectedCount}</strong>
                        </div>
                    </div>

                    <section className="sms-section">
                        <div className="sms-section-heading">
                            <div>
                                <h2>Select Customers</h2>
                                <p>
                                    Only customers with explicit SMS consent
                                    can be selected.
                                </p>
                            </div>

                            <input
                                type="search"
                                className="sms-search"
                                placeholder="Search name or mobile number..."
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);

                                    setPagination((previous) => ({
                                        ...previous,
                                        page: 1
                                    }));
                                }}
                            />
                        </div>

                        <div className="sms-table-wrapper">
                            <table className="sms-table">
                                <thead>
                                    <tr>
                                        <th>
                                            <input
                                                type="checkbox"
                                                checked={allEligibleSelected}
                                                onChange={toggleSelectAll}
                                                disabled={
                                                    eligibleCustomers.length === 0
                                                }
                                                aria-label="Select all opted-in customers"
                                            />
                                        </th>

                                        <th>Customer Name</th>
                                        <th>Mobile Number</th>
                                        <th>Total Orders</th>
                                        <th>Last Order</th>
                                        <th>SMS Consent</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td
                                                colSpan="6"
                                                className="sms-empty"
                                            >
                                                Loading customers...
                                            </td>
                                        </tr>
                                    ) : customers.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="6"
                                                className="sms-empty"
                                            >
                                                No customers found.
                                            </td>
                                        </tr>
                                    ) : (
                                        customers.map((customer) => {
                                            const optedIn =
                                                customer.consentStatus ===
                                                "Opted In";

                                            return (
                                                <tr
                                                    key={
                                                        customer.customerPhone
                                                    }
                                                >
                                                    <td>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedPhones.includes(
                                                                customer.customerPhone
                                                            )}
                                                            disabled={!optedIn}
                                                            onChange={() =>
                                                                toggleCustomer(
                                                                    customer.customerPhone
                                                                )
                                                            }
                                                            aria-label={`Select ${customer.customerName ||
                                                                "customer"
                                                                }`}
                                                        />
                                                    </td>

                                                    <td>
                                                        {customer.customerName ||
                                                            "Customer"}
                                                    </td>

                                                    <td>
                                                        {customer.customerPhone}
                                                    </td>

                                                    <td>
                                                        {customer.totalOrders ?? 0}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            customer.lastOrderAt
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`sms-consent ${optedIn
                                                                    ? "sms-consent-in"
                                                                    : "sms-consent-out"
                                                                }`}
                                                        >
                                                            {customer.consentStatus ||
                                                                "Not Given"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="sms-pagination">
                            <span>
                                {pagination.total ?? 0} customers
                            </span>

                            <div>
                                <button
                                    type="button"
                                    disabled={
                                        pagination.page <= 1 || loading
                                    }
                                    onClick={() =>
                                        setPagination((previous) => ({
                                            ...previous,
                                            page: previous.page - 1
                                        }))
                                    }
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {pagination.page} of{" "}
                                    {pagination.totalPages || 1}
                                </span>

                                <button
                                    type="button"
                                    disabled={
                                        pagination.page >=
                                        (pagination.totalPages || 1) ||
                                        loading
                                    }
                                    onClick={() =>
                                        setPagination((previous) => ({
                                            ...previous,
                                            page: previous.page + 1
                                        }))
                                    }
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </section>

                    <section className="sms-section sms-compose-section">
                        <div className="sms-section-heading">
                            <div>
                                <h2>Compose SMS</h2>
                                <p>
                                    Your message will be sent to the selected
                                    opted-in customers.
                                </p>
                            </div>
                        </div>

                        <label htmlFor="sms-message">
                            Message
                        </label>

                        <textarea
                            id="sms-message"
                            value={message}
                            onChange={(event) =>
                                setMessage(event.target.value)
                            }
                            placeholder="Type your promotional SMS message here..."
                            maxLength={1000}
                            rows={5}
                        />

                        <div className="sms-compose-footer">
                            <span>
                                {message.length}/1000 characters
                            </span>

                            <span>
                                Recipients:{" "}
                                <strong>{selectedCount}</strong>
                            </span>
                        </div>

                        <button
                            type="button"
                            className="sms-send-button"
                            onClick={handleSendSms}
                            disabled={
                                sending ||
                                selectedCount === 0 ||
                                !message.trim()
                            }
                        >
                            {sending ? "Sending..." : "Send SMS"}
                        </button>

                        <p className="sms-delivery-note">
                            Provider acceptance is not proof of SMS delivery.
                            Delivery status depends on provider reports.
                        </p>
                    </section>
                </>
            ) : (
                <section className="sms-section">
                    <div className="sms-section-heading">
                        <div>
                            <h2>SMS Campaign History</h2>
                            <p>
                                Recent campaigns created by your restaurant.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="sms-refresh-button"
                            onClick={fetchHistory}
                            disabled={historyLoading}
                        >
                            Refresh
                        </button>
                    </div>

                    <div className="sms-table-wrapper">
                        <table className="sms-table">
                            <thead>
                                <tr>
                                    <th>Message</th>
                                    <th>Recipients</th>
                                    <th>Accepted</th>
                                    <th>Delivered</th>
                                    <th>Failed</th>
                                    <th>Status</th>
                                    <th>Created At</th>
                                </tr>
                            </thead>

                            <tbody>
                                {historyLoading ? (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="sms-empty"
                                        >
                                            Loading campaign history...
                                        </td>
                                    </tr>
                                ) : history.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="sms-empty"
                                        >
                                            No SMS campaigns found.
                                        </td>
                                    </tr>
                                ) : (
                                    history.map((campaign) => (
                                        <tr key={campaign._id}>
                                            <td className="sms-history-message">
                                                {campaign.message}
                                            </td>

                                            <td>
                                                {campaign.totalRecipients ?? 0}
                                            </td>

                                            <td>
                                                {campaign.acceptedCount ?? 0}
                                            </td>

                                            <td>
                                                {campaign.deliveredCount ?? 0}
                                            </td>

                                            <td>
                                                {campaign.failedCount ?? 0}
                                            </td>

                                            <td>
                                                {campaign.campaignStatus || "—"}
                                            </td>

                                            <td>
                                                {formatDate(campaign.createdAt)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
};

export default SmsMessagePanel;
