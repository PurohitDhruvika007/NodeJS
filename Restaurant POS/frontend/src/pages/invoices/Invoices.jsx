import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaEye,
    FaSearch,
    FaSyncAlt,
    FaFileInvoice,
    FaDownload
} from "react-icons/fa";

import { fetchInvoices } from "../../redux/slices/invoiceSlice";

import Loader from "../../components/common/Loader";
import { formatDate } from "../../utils/formatDate";
import formatCurrency from "../../utils/formatCurrency";

import "./Invoices.css";

const Invoices = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        invoices = [],
        isLoading,
        isError,
        message
    } = useSelector((state) => state.invoices);

    const [search, setSearch] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("All");

    useEffect(() => {
        dispatch(fetchInvoices());
    }, [dispatch]);

    const loadInvoices = () => {
        dispatch(fetchInvoices());
    };

    const getInvoiceNumber = (invoice) => {
        return (
            invoice.invoiceNumber ||
            invoice.invoiceId ||
            invoice.order?.orderId ||
            invoice.orderId ||
            invoice._id
        );
    };

    const getOrderId = (invoice) => {
        return (
            invoice.order?.orderId ||
            invoice.orderId ||
            "N/A"
        );
    };

    const getCustomerName = (invoice) => {
        return (
            invoice.customerName ||
                invoice.customer?.name ||
                invoice.order?.customerName ||
                invoice.order?.table?.tableNumber
                ? invoice.customerName ||
                invoice.customer?.name ||
                invoice.order?.customerName ||
                `Table ${invoice.order?.table?.tableNumber}`
                : "Walk-in Customer"
        );
    };

    const getPaymentMethod = (invoice) => {
        return (
            invoice.payment?.paymentMethod ||
            invoice.paymentMethod ||
            invoice.payment?.method ||
            "N/A"
        );
    };

    const getAmount = (invoice) => {
        return Number(
            invoice.totalAmount ??
            invoice.grandTotal ??
            invoice.amount ??
            invoice.order?.totalAmount ??
            0
        );
    };

    const filteredInvoices = useMemo(() => {
        return invoices.filter((invoice) => {
            const searchText = search.trim().toLowerCase();

            const invoiceNumber = String(
                getInvoiceNumber(invoice) || ""
            ).toLowerCase();

            const orderId = String(
                getOrderId(invoice)
            ).toLowerCase();

            const customerName = String(
                getCustomerName(invoice)
            ).toLowerCase();

            const matchesSearch =
                !searchText ||
                invoiceNumber.includes(searchText) ||
                orderId.includes(searchText) ||
                customerName.includes(searchText);

            const paymentStatus =
                invoice.payment?.status ||
                invoice.paymentStatus ||
                "Paid";

            const matchesPayment =
                paymentFilter === "All" ||
                paymentStatus === paymentFilter;

            return matchesSearch && matchesPayment;
        });
    }, [invoices, search, paymentFilter]);

    const totalRevenue = invoices.reduce(
        (total, invoice) => total + getAmount(invoice),
        0
    );

    const totalInvoices = invoices.length;

    const paidInvoices = invoices.filter((invoice) => {
        const status =
            invoice.payment?.status ||
            invoice.paymentStatus ||
            "Paid";

        return status === "Paid";
    }).length;

    const handleViewInvoice = (invoice) => {
        navigate(`/manager/invoices/${invoice._id}`);
    };

    const handleDownload = (invoice) => {
        navigate(`/manager/invoices/${invoice._id}?action=download`);
    };

    if (isLoading && invoices.length === 0) {
        return <Loader />;
    }

    return (
        <div className="invoices-page">
            <div className="invoices-header">
                <div>
                    <h1>Invoices</h1>
                    <p>
                        View and manage completed order invoices.
                    </p>
                </div>

                <button
                    type="button"
                    className="invoices-refresh-btn"
                    onClick={loadInvoices}
                    disabled={isLoading}
                >
                    <FaSyncAlt />
                    Refresh
                </button>
            </div>

            {isError && (
                <div className="invoices-error">
                    {message || "Unable to load invoices."}
                </div>
            )}

            <div className="invoices-stats">
                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon">
                        <FaFileInvoice />
                    </div>

                    <div>
                        <span>Total Invoices</span>
                        <h3>{totalInvoices}</h3>
                    </div>
                </div>

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon paid">
                        <FaFileInvoice />
                    </div>

                    <div>
                        <span>Paid Invoices</span>
                        <h3>{paidInvoices}</h3>
                    </div>
                </div>

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon revenue">
                        <FaFileInvoice />
                    </div>

                    <div>
                        <span>Total Revenue</span>
                        <h3>{formatCurrency(totalRevenue)}</h3>
                    </div>
                </div>
            </div>

            <div className="invoices-content">
                <div className="invoices-toolbar">
                    <div className="invoices-search">
                        <FaSearch />

                        <input
                            type="search"
                            placeholder="Search invoice, order or customer..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        value={paymentFilter}
                        onChange={(event) =>
                            setPaymentFilter(event.target.value)
                        }
                    >
                        <option value="All">All Payments</option>
                        <option value="Paid">Paid</option>
                        <option value="Unpaid">Unpaid</option>
                    </select>
                </div>

                {filteredInvoices.length === 0 ? (
                    <div className="invoices-empty">
                        <FaFileInvoice />

                        <h3>No Invoices Found</h3>

                        <p>
                            {invoices.length === 0
                                ? "Invoices will appear here after successful order payments."
                                : "No invoices match your search or selected filter."}
                        </p>
                    </div>
                ) : (
                    <div className="invoices-table-wrapper">
                        <table className="invoices-table">
                            <thead>
                                <tr>
                                    <th>Invoice ID</th>
                                    <th>Order ID</th>
                                    <th>Customer / Table</th>
                                    <th>Date</th>
                                    <th>Payment Method</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredInvoices.map((invoice) => {
                                    const paymentStatus =
                                        invoice.payment?.status ||
                                        invoice.paymentStatus ||
                                        "Paid";

                                    return (
                                        <tr key={invoice._id}>
                                            <td>
                                                <strong>
                                                    {getInvoiceNumber(invoice)}
                                                </strong>
                                            </td>

                                            <td>{getOrderId(invoice)}</td>

                                            <td>
                                                {getCustomerName(invoice)}
                                            </td>

                                            <td>
                                                {invoice.createdAt
                                                    ? formatDate(invoice.createdAt)
                                                    : invoice.invoiceDate
                                                        ? formatDate(invoice.invoiceDate)
                                                        : "N/A"}
                                            </td>

                                            <td>
                                                {getPaymentMethod(invoice)}
                                            </td>

                                            <td>
                                                <strong>
                                                    {formatCurrency(
                                                        getAmount(invoice)
                                                    )}
                                                </strong>
                                            </td>

                                            <td>
                                                <span
                                                    className={`invoice-status ${paymentStatus.toLowerCase()
                                                        }`}
                                                >
                                                    {paymentStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="invoice-actions">
                                                    <button
                                                        type="button"
                                                        title="View Invoice"
                                                        onClick={() =>
                                                            handleViewInvoice(invoice)
                                                        }
                                                    >
                                                        <FaEye />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Download Invoice"
                                                        onClick={() =>
                                                            handleDownload(invoice)
                                                        }
                                                    >
                                                        <FaDownload />
                                                    </button>
                                                </div>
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

export default Invoices;