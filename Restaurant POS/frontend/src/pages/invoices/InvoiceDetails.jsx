
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    FaArrowLeft,
    FaDownload,
    FaPrint,
    FaReceipt
} from "react-icons/fa";

import {
    fetchInvoiceById,
    clearSelectedInvoice
} from "../../redux/slices/invoiceSlice";

import invoiceService from "../../services/invoiceService";
import Loader from "../../components/common/Loader";
import formatCurrency from "../../utils/formatCurrency";
import downloadFile from "../../utils/downloadFile";
import { formatDate, formatDateTime } from "../../utils/formatDate";

import "./InvoiceDetails.css";

const getId = (value) => {
    if (!value) return "—";

    if (typeof value === "object") {
        return value._id || value.id || "—";
    }

    return value;
};

const getName = (value) => {
    if (!value) return "—";

    if (typeof value === "string") return value;

    return (
        value.name ||
        value.fullName ||
        value.username ||
        value.customerName ||
        "—"
    );
};

const getInvoiceItems = (invoice) => {
    return (
        invoice?.items ||
        invoice?.order?.items ||
        invoice?.order?.orderItems ||
        []
    );
};

function InvoiceDetails() {
    const { id } = useParams();
    const dispatch = useDispatch();

    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState("");

    const {
        selectedInvoice,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.invoices);

    useEffect(() => {
        dispatch(clearSelectedInvoice());
        dispatch(fetchInvoiceById(id));

        return () => {
            dispatch(clearSelectedInvoice());
        };
    }, [dispatch, id]);

    const invoice = selectedInvoice;
    const order = invoice?.order || {};
    const payment = invoice?.payment || {};
    const items = getInvoiceItems(invoice);

    // Restaurant details from backend Restaurant Settings
    const restaurantSettings = invoice?.restaurantSettings || {};

    const restaurantName = restaurantSettings.name || "Restaurant";
    const restaurantLogo = restaurantSettings.logo || "";
    const restaurantAddress = restaurantSettings.address || "";
    const restaurantPhone = restaurantSettings.phone || "";
    const restaurantEmail = restaurantSettings.email || "";
    const restaurantGstin = restaurantSettings.gstin || "";

    const invoiceNumber =
        invoice?.invoiceNumber ||
        invoice?.invoiceNo ||
        invoice?._id ||
        "invoice";

    const customerName =
        invoice?.customerName ||
        order?.customerName ||
        getName(invoice?.customer);

    const customerPhone =
        invoice?.customerPhone ||
        invoice?.customer?.phone ||
        order?.customerPhone ||
        "";

    const customerEmail =
        invoice?.customer?.email ||
        order?.customer?.email ||
        "";

    const table =
        invoice?.table ||
        order?.table ||
        {};

    const employee =
        invoice?.generatedBy ||
        invoice?.employee ||
        order?.employee ||
        invoice?.createdBy ||
        {};

    const subtotal = Number(
        invoice?.subtotal ??
        order?.subtotal ??
        items.reduce(
            (total, item) =>
                total +
                Number(item.price || item.unitPrice || 0) *
                Number(item.quantity || 0),
            0
        )
    );

    const tax = Number(
        invoice?.gstAmount ??
        invoice?.tax ??
        invoice?.taxAmount ??
        order?.gstAmount ??
        order?.tax ??
        0
    );

    const discount = Number(
        invoice?.discountAmount ??
        invoice?.discount ??
        order?.discountAmount ??
        order?.discount ??
        0
    );

    const total = Number(
        invoice?.grandTotal ??
        invoice?.totalAmount ??
        invoice?.total ??
        order?.grandTotal ??
        order?.totalAmount ??
        order?.total ??
        0
    );

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = async () => {
        if (!id || isDownloading) return;

        try {
            setIsDownloading(true);
            setDownloadError("");

            const pdfBlob = await invoiceService.downloadInvoicePDF(id);

            downloadFile(
                pdfBlob,
                `${invoiceNumber}.pdf`,
                "application/pdf"
            );
        } catch (error) {
            setDownloadError(
                error.response?.data?.message ||
                "Unable to download invoice PDF. Please try again."
            );
        } finally {
            setIsDownloading(false);
        }
    };

    if (isLoading && !invoice) {
        return (
            <div className="invoice-details-loading">
                <Loader />
            </div>
        );
    }

    if (isError || !invoice) {
        return (
            <div className="invoice-details-page">
                <div className="invoice-details-error">
                    <FaReceipt />
                    <h3>Invoice Not Found</h3>
                    <p>{message || "Unable to load invoice details."}</p>

                    <Link
                        to="/manager/invoices"
                        className="invoice-back-btn"
                    >
                        <FaArrowLeft />
                        Back to Invoices
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="invoice-details-page">
            <div className="invoice-details-header no-print">
                <div>
                    <Link
                        to="/manager/invoices"
                        className="invoice-details-back"
                    >
                        <FaArrowLeft />
                        Back to Invoices
                    </Link>

                    <h2>Invoice Details</h2>
                    <p>View complete invoice and payment information.</p>
                </div>

                <div className="invoice-details-actions">
                    <button
                        type="button"
                        className="invoice-print-btn"
                        onClick={handlePrint}
                    >
                        <FaPrint />
                        Print
                    </button>

                    <button
                        type="button"
                        className="invoice-download-btn"
                        onClick={handleDownload}
                        disabled={isDownloading}
                    >
                        <FaDownload />
                        {isDownloading ? "Downloading..." : "Download PDF"}
                    </button>
                </div>
            </div>

            {downloadError && (
                <div className="invoice-details-error no-print">
                    <p>{downloadError}</p>
                </div>
            )}

            <div className="invoice-document">
                <div className="invoice-document-top">
                    <div className="invoice-brand">
                        <div className="invoice-brand-icon">
                            {restaurantLogo ? (
                                <img
                                    src={restaurantLogo}
                                    alt={`${restaurantName} logo`}
                                    onError={(event) => {
                                        event.currentTarget.style.display = "none";
                                    }}
                                />
                            ) : (
                                <FaReceipt />
                            )}
                        </div>

                        <div>
                            <h2>{restaurantName}</h2>

                            {restaurantAddress && (
                                <p>{restaurantAddress}</p>
                            )}

                            {restaurantPhone && (
                                <p>Phone: {restaurantPhone}</p>
                            )}

                            {restaurantEmail && (
                                <p>Email: {restaurantEmail}</p>
                            )}

                            {restaurantGstin && (
                                <p>GSTIN: {restaurantGstin}</p>
                            )}
                        </div>
                    </div>

                    <div className="invoice-title">
                        <h1>INVOICE</h1>
                        <span>{invoiceNumber}</span>
                    </div>
                </div>

                <div className="invoice-document-divider" />

                <div className="invoice-info-grid">
                    <div className="invoice-info-block">
                        <h4>Bill To</h4>

                        <p className="invoice-info-primary">
                            {customerName}
                        </p>

                        {customerEmail && <p>{customerEmail}</p>}
                        {customerPhone && <p>{customerPhone}</p>}
                    </div>

                    <div className="invoice-info-block invoice-info-right">
                        <div className="invoice-info-line">
                            <span>Invoice Number</span>
                            <strong>{invoiceNumber}</strong>
                        </div>

                        <div className="invoice-info-line">
                            <span>Invoice Date</span>
                            <strong>
                                {formatDate(
                                    invoice?.createdAt ||
                                    invoice?.invoiceDate ||
                                    invoice?.date
                                )}
                            </strong>
                        </div>

                        <div className="invoice-info-line">
                            <span>Order ID</span>
                            <strong>
                                {order?.orderId || getId(order)}
                            </strong>
                        </div>

                        <div className="invoice-info-line">
                            <span>Table</span>
                            <strong>
                                {table?.tableNumber
                                    ? `Table ${table.tableNumber}`
                                    : table?.name || getId(table)}
                            </strong>
                        </div>
                    </div>
                </div>

                <div className="invoice-extra-info">
                    <div>
                        <span>Served By</span>
                        <strong>{getName(employee)}</strong>
                    </div>

                    <div>
                        <span>Order Date</span>
                        <strong>
                            {formatDateTime(
                                order?.createdAt ||
                                invoice?.orderDate
                            )}
                        </strong>
                    </div>

                    <div>
                        <span>Payment Method</span>
                        <strong>
                            {payment?.method ||
                                payment?.paymentMethod ||
                                invoice?.paymentMethod ||
                                "—"}
                        </strong>
                    </div>

                    <div>
                        <span>Payment Status</span>
                        <strong className="invoice-paid-status">
                            {payment?.status ||
                                invoice?.paymentStatus ||
                                "Paid"}
                        </strong>
                    </div>
                </div>

                <div className="invoice-items-wrapper">
                    <table className="invoice-items-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Item Description</th>
                                <th>Price</th>
                                <th>Quantity</th>
                                <th className="invoice-amount-column">
                                    Amount
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {items.length > 0 ? (
                                items.map((item, index) => {
                                    const quantity = Number(
                                        item.quantity || 0
                                    );

                                    const price = Number(
                                        item.price ||
                                        item.unitPrice ||
                                        item.dish?.price ||
                                        0
                                    );

                                    const amount =
                                        Number(item.totalPrice) ||
                                        Number(item.subtotal) ||
                                        price * quantity;

                                    return (
                                        <tr
                                            key={
                                                item._id ||
                                                item.dish?._id ||
                                                index
                                            }
                                        >
                                            <td>{index + 1}</td>

                                            <td>
                                                <strong>
                                                    {getName(
                                                        item.dish ||
                                                        item.name ||
                                                        item
                                                    )}
                                                </strong>
                                            </td>

                                            <td>{formatCurrency(price)}</td>

                                            <td>{quantity}</td>

                                            <td className="invoice-amount-column">
                                                {formatCurrency(amount)}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="invoice-empty-items"
                                    >
                                        No item details available.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="invoice-bottom-section">
                    <div className="invoice-payment-note">
                        <h4>Payment Information</h4>

                        <p>
                            Payment received in full. Thank you for dining
                            with {restaurantName}.
                        </p>

                        {payment?.transactionReference && (
                            <p>
                                Transaction Reference: {payment.transactionReference}
                            </p>
                        )}

                        {payment?.transactionId && (
                            <p>
                                Transaction ID: {payment.transactionId}
                            </p>
                        )}

                        {payment?.paidAt && (
                            <p>
                                Paid On: {formatDateTime(payment.paidAt)}
                            </p>
                        )}
                    </div>

                    <div className="invoice-total-box">
                        <div className="invoice-total-line">
                            <span>Subtotal</span>
                            <strong>{formatCurrency(subtotal)}</strong>
                        </div>

                        {discount > 0 && (
                            <div className="invoice-total-line">
                                <span>Discount</span>
                                <strong>
                                    - {formatCurrency(discount)}
                                </strong>
                            </div>
                        )}

                        {tax > 0 && (
                            <div className="invoice-total-line">
                                <span>GST</span>
                                <strong>{formatCurrency(tax)}</strong>
                            </div>
                        )}

                        <div className="invoice-grand-total">
                            <span>Total Paid</span>
                            <strong>{formatCurrency(total)}</strong>
                        </div>
                    </div>
                </div>

                <div className="invoice-document-footer">
                    <p>Thank you for choosing {restaurantName}!</p>
                    {restaurantGstin && (
                        <span>GSTIN: {restaurantGstin}</span>
                    )}
                </div>
            </div>
        </div>
    );
}

export default InvoiceDetails;
