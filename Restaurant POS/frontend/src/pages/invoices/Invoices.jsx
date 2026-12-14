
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
import invoiceService from "../../services/invoiceService";
import downloadFile from "../../utils/downloadFile";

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
    const [downloadingId, setDownloadingId] = useState(null);
    const [downloadError, setDownloadError] = useState("");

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
            (invoice.order?.table?.tableNumber
                ? `Table ${invoice.order.table.tableNumber}`
                : "Walk-in Customer")
        );
    };

    const getPaymentMethod = (invoice) => {
        return (
            invoice.payment?.method ||
            invoice.payment?.paymentMethod ||
            invoice.paymentMethod ||
            "N/A"
        );
    };

    const getPaymentStatus = (invoice) => {
        const status =
            invoice.paymentStatus ||
            invoice.payment?.status ||
            "Paid";

        if (status === "Success" || status === "Paid") {
            return "Paid";
        }

        if (status === "Failed" || status === "Unpaid") {
            return "Unpaid";
        }

        return status;
    };

    const getAmount = (invoice) => {
        return Number(
            invoice.grandTotal ??
            invoice.totalAmount ??
            invoice.amount ??
            invoice.order?.grandTotal ??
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

            const paymentStatus = getPaymentStatus(invoice);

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

    const paidInvoices = invoices.filter(
        (invoice) => getPaymentStatus(invoice) === "Paid"
    ).length;

    const handleViewInvoice = (invoice) => {
        navigate(`/manager/invoices/${invoice._id}`);
    };

    const handleDownload = async (invoice) => {
        if (!invoice?._id || downloadingId) return;

        try {
            setDownloadingId(invoice._id);
            setDownloadError("");

            const pdfBlob = await invoiceService.downloadInvoicePDF(
                invoice._id
            );

            const invoiceNumber = getInvoiceNumber(invoice);

            downloadFile(
                pdfBlob,
                `${invoiceNumber}.pdf`,
                "application/pdf"
            );
        } catch {
            setDownloadError(
                `Unable to download invoice ${getInvoiceNumber(invoice)}. Please try again.`
            );
        } finally {
            setDownloadingId(null);
        }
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

            {downloadError && (
                <div className="invoices-error">
                    {downloadError}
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
                                        getPaymentStatus(invoice);

                                    const isRowDownloading =
                                        downloadingId === invoice._id;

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
                                                    className={`invoice-status ${paymentStatus.toLowerCase()}`}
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
                                                        disabled={Boolean(downloadingId)}
                                                    >
                                                        <FaDownload />
                                                        {isRowDownloading && (
                                                            <span className="invoice-download-progress">
                                                                ...
                                                            </span>
                                                        )}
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
