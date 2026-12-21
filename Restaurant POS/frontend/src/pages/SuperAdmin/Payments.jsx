
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    Search,
    RefreshCw,
    Receipt,
    CreditCard
} from "lucide-react";

import {
    fetchSuperAdminPayments,
    clearSuperAdminPaymentError,
    clearSuperAdminPaymentMessage
} from "../../redux/slices/superAdminPaymentSlice";

import "./Payments.css";

const Payments = () => {
    const dispatch = useDispatch();

    const {
        payments,
        isLoading,
        error,
        message
    } = useSelector((state) => state.superAdminPayments);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");

    useEffect(() => {
        dispatch(fetchSuperAdminPayments());
    }, [dispatch]);

    const paymentList = useMemo(() => {
        const list = Array.isArray(payments) ? payments : [];

        return list.filter((payment) => {
            const restaurantName =
                payment.restaurant?.restaurantName ||
                payment.restaurant?.name ||
                payment.restaurantName ||
                "";

            const paymentId = payment._id || "";
            const method = payment.paymentMethod || payment.method || "";

            const searchText =
                `${restaurantName} ${paymentId} ${method}`.toLowerCase();

            const matchesSearch = searchText.includes(
                search.toLowerCase()
            );

            const matchesStatus =
                status === "All" ||
                String(payment.status || "").toLowerCase() ===
                status.toLowerCase();

            return matchesSearch && matchesStatus;
        });
    }, [payments, search, status]);

    const handleRefresh = () => {
        dispatch(clearSuperAdminPaymentError());
        dispatch(clearSuperAdminPaymentMessage());
        dispatch(fetchSuperAdminPayments());
    };

    const formatAmount = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const getStatusClass = (value) => {
        const normalized = String(value || "").toLowerCase();

        if (["completed", "success", "paid"].includes(normalized)) {
            return "success";
        }

        if (["failed", "cancelled", "canceled"].includes(normalized)) {
            return "failed";
        }

        return "pending";
    };

    return (
        <div className="sa-payments-page">
            <div className="sa-payments-heading">
                <div>
                    <h1>Payments</h1>
                    <p>View and monitor restaurant payment records.</p>
                </div>

                <button
                    type="button"
                    className="sa-payments-refresh"
                    onClick={handleRefresh}
                    disabled={isLoading}
                >
                    <RefreshCw size={16} />
                    {isLoading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            <div className="sa-payments-toolbar">
                <div className="sa-payments-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search restaurant, payment ID..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    className="sa-payments-filter"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="All">All Status</option>
                    <option value="Completed">Completed</option>
                    <option value="Success">Success</option>
                    <option value="Pending">Pending</option>
                    <option value="Failed">Failed</option>
                    <option value="Cancelled">Cancelled</option>
                </select>
            </div>

            {error && (
                <div className="sa-payments-alert error">
                    {typeof error === "string"
                        ? error
                        : error.message || "Something went wrong."}
                </div>
            )}

            {message && (
                <div className="sa-payments-alert success">
                    {message}
                </div>
            )}

            <div className="sa-payments-table-card">
                <div className="sa-payments-table-heading">
                    <div>
                        <h3>Payment Transactions</h3>
                        <p>All recorded transactions</p>
                    </div>

                    <span>{paymentList.length} payments</span>
                </div>

                {isLoading ? (
                    <div className="sa-payments-empty">
                        Loading payment records...
                    </div>
                ) : paymentList.length === 0 ? (
                    <div className="sa-payments-empty">
                        <Receipt size={30} />
                        <h3>No payments found</h3>
                        <p>No matching payment records are available.</p>
                    </div>
                ) : (
                    <div className="sa-payments-table-wrapper">
                        <table className="sa-payments-table">
                            <thead>
                                <tr>
                                    <th>Payment ID</th>
                                    <th>Restaurant</th>
                                    <th>Amount</th>
                                    <th>Payment Method</th>
                                    <th>Transaction Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paymentList.map((payment) => {
                                    const restaurant =
                                        payment.restaurant || {};

                                    const restaurantName =
                                        restaurant.restaurantName ||
                                        restaurant.name ||
                                        payment.restaurantName ||
                                        "Unknown Restaurant";

                                    const paymentStatus =
                                        payment.status || "Pending";

                                    return (
                                        <tr key={payment._id}>
                                            <td>
                                                <div className="sa-payment-id">
                                                    <CreditCard size={15} />
                                                    {payment._id
                                                        ? `#${payment._id.slice(-8)}`
                                                        : "—"}
                                                </div>
                                            </td>

                                            <td>
                                                <strong className="sa-payment-restaurant">
                                                    {restaurantName}
                                                </strong>
                                            </td>

                                            <td className="sa-payment-amount">
                                                {formatAmount(
                                                    payment.amount ??
                                                    payment.totalAmount ??
                                                    payment.price
                                                )}
                                            </td>

                                            <td>
                                                {payment.paymentMethod ||
                                                    payment.method ||
                                                    "—"}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    payment.paymentDate ||
                                                    payment.createdAt
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`sa-payment-status ${getStatusClass(
                                                        paymentStatus
                                                    )}`}
                                                >
                                                    {paymentStatus}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Payments;
