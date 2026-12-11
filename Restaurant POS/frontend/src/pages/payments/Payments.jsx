
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FaSearch,
    FaSyncAlt,
    FaUndo,
    FaCreditCard,
    FaMoneyBillWave,
    FaCheckCircle,
    FaClock,
    FaTimesCircle
} from "react-icons/fa";

import {
    fetchPayments,
    refundPayment,
    clearPaymentError
} from "../../redux/slices/paymentSlice";

import Loader from "../../components/common/Loader";
import "./Payments.css";

const formatCurrency = (amount = 0) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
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

const Payments = () => {
    const dispatch = useDispatch();

    const {
        payments = [],
        loading,
        refundLoading,
        error,
        refundError
    } = useSelector((state) => state.payments || {});

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [methodFilter, setMethodFilter] = useState("All");
    const [dateFilter, setDateFilter] = useState("All");

    useEffect(() => {
        dispatch(fetchPayments());
    }, [dispatch]);

    const filteredPayments = useMemo(() => {
        const now = new Date();

        return payments.filter((payment) => {
            const orderNumber =
                payment.order?.orderId || "";

            const paymentNumber =
                payment.paymentId || "";

            const employeeName =
                payment.receivedBy?.name || "";

            const searchMatch = [
                orderNumber,
                paymentNumber,
                employeeName,
                payment.transactionReference || ""
            ].some((value) =>
                value.toLowerCase().includes(search.toLowerCase())
            );

            const statusMatch =
                statusFilter === "All" ||
                payment.status === statusFilter;

            const methodMatch =
                methodFilter === "All" ||
                payment.method === methodFilter;

            let dateMatch = true;
            const paymentDate = new Date(payment.createdAt);

            if (dateFilter === "Today") {
                dateMatch =
                    paymentDate.toDateString() === now.toDateString();
            }

            if (dateFilter === "This Month") {
                dateMatch =
                    paymentDate.getMonth() === now.getMonth() &&
                    paymentDate.getFullYear() === now.getFullYear();
            }

            if (dateFilter === "This Year") {
                dateMatch =
                    paymentDate.getFullYear() === now.getFullYear();
            }

            return (
                searchMatch &&
                statusMatch &&
                methodMatch &&
                dateMatch
            );
        });
    }, [
        payments,
        search,
        statusFilter,
        methodFilter,
        dateFilter
    ]);

    const totalCollected = payments
        .filter((payment) => payment.status === "Success")
        .reduce((total, payment) => total + payment.amount, 0);

    const successfulCount = payments.filter(
        (payment) => payment.status === "Success"
    ).length;

    const refundedAmount = payments
        .filter((payment) => payment.status === "Refunded")
        .reduce((total, payment) => total + payment.amount, 0);

    const handleRefund = async (payment) => {
        const confirmed = window.confirm(
            `Are you sure you want to refund ${payment.paymentId}?`
        );

        if (!confirmed) return;

        const result = await dispatch(refundPayment(payment._id));

        if (refundPayment.fulfilled.match(result)) {
            dispatch(fetchPayments());
        }
    };

    const handleRefresh = () => {
        dispatch(clearPaymentError());
        dispatch(fetchPayments());
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "Success":
                return "payment-status-success";
            case "Refunded":
                return "payment-status-refunded";
            case "Failed":
                return "payment-status-failed";
            default:
                return "";
        }
    };

    if (loading && payments.length === 0) {
        return <Loader />;
    }

    return (
        <div className="payments-page">
            <div className="payments-header">
                <div>
                    <span className="payments-eyebrow">
                        FINANCIAL MANAGEMENT
                    </span>
                    <h2>Payments</h2>
                    <p>Track, manage and monitor all transactions.</p>
                </div>

                <button
                    className="payments-refresh-btn"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <FaSyncAlt className={loading ? "spin" : ""} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="payments-alert payments-alert-error">
                    {error}
                </div>
            )}

            {refundError && (
                <div className="payments-alert payments-alert-error">
                    {refundError}
                </div>
            )}

            <div className="payments-stats">
                <div className="payment-stat-card">
                    <div className="payment-stat-icon collected">
                        <FaMoneyBillWave />
                    </div>
                    <div>
                        <span>Total Collected</span>
                        <h3>{formatCurrency(totalCollected)}</h3>
                    </div>
                </div>

                <div className="payment-stat-card">
                    <div className="payment-stat-icon successful">
                        <FaCheckCircle />
                    </div>
                    <div>
                        <span>Successful Payments</span>
                        <h3>{successfulCount}</h3>
                    </div>
                </div>

                <div className="payment-stat-card">
                    <div className="payment-stat-icon refunded">
                        <FaUndo />
                    </div>
                    <div>
                        <span>Total Refunded</span>
                        <h3>{formatCurrency(refundedAmount)}</h3>
                    </div>
                </div>

                <div className="payment-stat-card">
                    <div className="payment-stat-icon transactions">
                        <FaCreditCard />
                    </div>
                    <div>
                        <span>Total Transactions</span>
                        <h3>{payments.length}</h3>
                    </div>
                </div>
            </div>

            <div className="payments-content">
                <div className="payments-toolbar">
                    <div className="payments-search">
                        <FaSearch />
                        <input
                            type="text"
                            placeholder="Search payment, order or employee..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All Status</option>
                        <option value="Success">Success</option>
                        <option value="Refunded">Refunded</option>
                        <option value="Failed">Failed</option>
                    </select>

                    <select
                        value={methodFilter}
                        onChange={(e) => setMethodFilter(e.target.value)}
                    >
                        <option value="All">All Methods</option>
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                    </select>

                    <select
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                    >
                        <option value="All">All Dates</option>
                        <option value="Today">Today</option>
                        <option value="This Month">This Month</option>
                        <option value="This Year">This Year</option>
                    </select>
                </div>

                <div className="payments-table-header">
                    <div>
                        <h4>Transaction History</h4>
                        <p>
                            {filteredPayments.length} transactions found
                        </p>
                    </div>
                </div>

                <div className="payments-table-wrapper">
                    <table className="payments-table">
                        <thead>
                            <tr>
                                <th>Payment ID</th>
                                <th>Order ID</th>
                                <th>Date</th>
                                <th>Received By</th>
                                <th>Method</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredPayments.length > 0 ? (
                                filteredPayments.map((payment) => (
                                    <tr key={payment._id}>
                                        <td>
                                            <strong>
                                                {payment.paymentId}
                                            </strong>
                                        </td>

                                        <td>
                                            {payment.order?.orderId || "—"}
                                        </td>

                                        <td>
                                            {formatDate(payment.createdAt)}
                                        </td>

                                        <td>
                                            {payment.receivedBy?.name || "—"}
                                        </td>

                                        <td>
                                            <span className="payment-method">
                                                {payment.method}
                                            </span>
                                        </td>

                                        <td className="payment-amount">
                                            {formatCurrency(payment.amount)}
                                        </td>

                                        <td>
                                            <span
                                                className={`payment-status ${getStatusClass(payment.status)}`}
                                            >
                                                {payment.status === "Success" && <FaCheckCircle />}
                                                {payment.status === "Refunded" && <FaUndo />}
                                                {payment.status === "Failed" && <FaTimesCircle />}
                                                {payment.status}
                                            </span>
                                        </td>

                                        <td>
                                            {payment.status === "Success" ? (
                                                <button
                                                    className="payment-refund-btn"
                                                    onClick={() => handleRefund(payment)}
                                                    disabled={refundLoading}
                                                >
                                                    <FaUndo />
                                                    Refund
                                                </button>
                                            ) : (
                                                <span className="payment-no-action">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8">
                                        <div className="payments-empty">
                                            <FaClock />
                                            <h4>No payments found</h4>
                                            <p>
                                                Transactions will appear here
                                                after payments are collected.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Payments;
