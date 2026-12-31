import { useCallback, useEffect, useState } from "react";
import {
    FaPlus,
    FaTimes,
    FaEye,
    FaMoneyBillWave,
    FaBan,
    FaShoppingCart,
    FaTrash
} from "react-icons/fa";
import "./ManagerModules.css";
import purchaseService from "../../services/purchaseService";
import supplierService from "../../services/supplierService";
import inventoryService from "../../services/inventoryService";

const initialItem = {
    inventory: "",
    quantity: 1,
    purchasePrice: 0,
    gstPercentage: 0
};

const initialForm = {
    supplier: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    items: [{ ...initialItem }],
    discount: 0,
    paidAmount: 0,
    paymentMethod: "Cash",
    invoiceNumber: "",
    notes: ""
};

const PurchaseManagement = () => {
    const [purchases, setPurchases] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [form, setForm] = useState(initialForm);

    const [selectedPurchase, setSelectedPurchase] = useState(null);
    const [paymentForm, setPaymentForm] = useState({
        amount: "",
        paymentMethod: "Cash"
    });

    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [showPayment, setShowPayment] = useState(false);

    const [search, setSearch] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [purchaseResponse, supplierResponse, inventoryResponse] =
                await Promise.all([
                    purchaseService.getPurchases({
                        search,
                        paymentStatus: paymentFilter,
                        purchaseStatus: statusFilter
                    }),
                    supplierService.getSuppliers(),
                    inventoryService.getInventoryItems()
                ]);

            setPurchases(
                purchaseResponse.purchases || []
            );

            setSuppliers(
                supplierResponse.suppliers || []
            );

            setInventory(
                inventoryResponse.inventory ||
                inventoryResponse.items ||
                []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load purchase data."
            );
        } finally {
            setLoading(false);
        }
    }, [search, paymentFilter, statusFilter]);

    useEffect(() => {
        let active = true;

        const fetchData = async () => {
            try {
                setError("");

                const [
                    purchaseResponse,
                    supplierResponse,
                    inventoryResponse
                ] = await Promise.all([
                    purchaseService.getPurchases({
                        search,
                        paymentStatus: paymentFilter,
                        purchaseStatus: statusFilter
                    }),
                    supplierService.getSuppliers(),
                    inventoryService.getInventoryItems()
                ]);

                if (!active) return;

                setPurchases(purchaseResponse.purchases || []);
                setSuppliers(supplierResponse.suppliers || []);
                setInventory(
                    inventoryResponse.inventory ||
                    inventoryResponse.items ||
                    []
                );
            } catch (err) {
                if (!active) return;

                setError(
                    err.response?.data?.message ||
                    "Unable to load purchase data."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        const request = Promise.resolve().then(fetchData);

        return () => {
            active = false;
            void request;
        };
    }, [search, paymentFilter, statusFilter]);

    const handleItemChange = (index, field, value) => {
        setForm((previous) => {
            const updatedItems = [...previous.items];

            updatedItems[index] = {
                ...updatedItems[index],
                [field]: value
            };

            if (field === "inventory") {
                const selectedItem = inventory.find(
                    (item) => item._id === value
                );

                updatedItems[index].purchasePrice =
                    selectedItem?.purchasePrice ?? 0;
            }

            return {
                ...previous,
                items: updatedItems
            };
        });
    };

    const addItem = () => {
        setForm((previous) => ({
            ...previous,
            items: [
                ...previous.items,
                { ...initialItem }
            ]
        }));
    };

    const removeItem = (index) => {
        setForm((previous) => ({
            ...previous,
            items: previous.items.filter(
                (_, itemIndex) => itemIndex !== index
            )
        }));
    };

    const calculateItemTotal = (item) => {
        const subtotal =
            Number(item.quantity || 0) *
            Number(item.purchasePrice || 0);

        const gst =
            subtotal *
            Number(item.gstPercentage || 0) / 100;

        return subtotal + gst;
    };

    const subtotal = form.items.reduce(
        (total, item) =>
            total +
            Number(item.quantity || 0) *
            Number(item.purchasePrice || 0),
        0
    );

    const totalGST = form.items.reduce(
        (total, item) => {
            const itemSubtotal =
                Number(item.quantity || 0) *
                Number(item.purchasePrice || 0);

            return total +
                itemSubtotal *
                Number(item.gstPercentage || 0) / 100;
        },
        0
    );

    const grandTotal = Math.max(
        0,
        subtotal + totalGST - Number(form.discount || 0)
    );

    const resetForm = () => {
        setForm({
            ...initialForm,
            purchaseDate: new Date().toISOString().split("T")[0],
            items: [{ ...initialItem }]
        });

        setShowForm(false);
    };

    const handleCreatePurchase = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...form,
                discount: Number(form.discount),
                paidAmount: Number(form.paidAmount),
                items: form.items.map((item) => ({
                    inventory: item.inventory,
                    quantity: Number(item.quantity),
                    purchasePrice: Number(item.purchasePrice),
                    gstPercentage: Number(item.gstPercentage)
                }))
            };

            await purchaseService.createPurchase(payload);

            setSuccess("Purchase created successfully.");

            resetForm();
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create purchase."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleViewPurchase = async (purchaseId) => {
        try {
            setError("");

            const response =
                await purchaseService.getPurchaseById(purchaseId);

            setSelectedPurchase(
                response.purchase || response
            );

            setShowDetails(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load purchase details."
            );
        }
    };

    const handleOpenPayment = (purchase) => {
        setSelectedPurchase(purchase);

        setPaymentForm({
            amount: purchase.dueAmount || "",
            paymentMethod: "Cash"
        });

        setShowPayment(true);
    };

    const handlePayment = async (event) => {
        event.preventDefault();

        if (!selectedPurchase) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await purchaseService.addPurchasePayment(
                selectedPurchase._id,
                {
                    amount: Number(paymentForm.amount),
                    paymentMethod: paymentForm.paymentMethod
                }
            );

            setSuccess("Purchase payment added successfully.");

            setShowPayment(false);
            setSelectedPurchase(null);

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to add purchase payment."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleCancelPurchase = async (purchase) => {
        if (
            !window.confirm(
                `Cancel purchase ${purchase.purchaseNumber}?`
            )
        ) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await purchaseService.cancelPurchase(purchase._id);

            setSuccess("Purchase cancelled successfully.");

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to cancel purchase."
            );
        }
    };

    const formatCurrency = (amount) =>
        `₹${Number(amount || 0).toFixed(2)}`;

    return (
        <div className="container-fluid py-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">
                        Purchase Management
                    </h3>
                    <p className="text-muted mb-0">
                        Manage supplier purchases and payments.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                        setForm({
                            ...initialForm,
                            purchaseDate: new Date()
                                .toISOString()
                                .split("T")[0],
                            items: [{ ...initialItem }]
                        });

                        setShowForm(true);
                    }}
                >
                    <FaPlus className="me-2" />
                    Create Purchase
                </button>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-5">
                            <input
                                className="form-control"
                                placeholder="Search purchase number..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={paymentFilter}
                                onChange={(event) =>
                                    setPaymentFilter(event.target.value)
                                }
                            >
                                <option value="">
                                    All Payment Status
                                </option>
                                <option value="Unpaid">Unpaid</option>
                                <option value="Partially Paid">
                                    Partially Paid
                                </option>
                                <option value="Paid">Paid</option>
                            </select>
                        </div>

                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(event.target.value)
                                }
                            >
                                <option value="">
                                    All Purchase Status
                                </option>
                                <option value="Received">Received</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>

                        <div className="col-md-1">
                            <button
                                type="button"
                                className="btn btn-outline-secondary w-100"
                                onClick={loadData}
                            >
                                ↻
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h5 className="fw-bold mb-0">
                            Create Purchase
                        </h5>

                        <button
                            type="button"
                            className="btn btn-light btn-sm"
                            onClick={resetForm}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="card-body">
                        <form onSubmit={handleCreatePurchase}>
                            <div className="row g-3 mb-4">
                                <div className="col-md-6">
                                    <label className="form-label">
                                        Supplier *
                                    </label>

                                    <select
                                        className="form-select"
                                        value={form.supplier}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                supplier: event.target.value
                                            }))
                                        }
                                        required
                                    >
                                        <option value="">
                                            Select Supplier
                                        </option>

                                        {suppliers
                                            .filter((supplier) => supplier.isActive)
                                            .map((supplier) => (
                                                <option
                                                    key={supplier._id}
                                                    value={supplier._id}
                                                >
                                                    {supplier.supplierName}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        Purchase Date *
                                    </label>

                                    <input
                                        type="date"
                                        className="form-control"
                                        value={form.purchaseDate}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                purchaseDate: event.target.value
                                            }))
                                        }
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        Invoice Number
                                    </label>

                                    <input
                                        className="form-control"
                                        value={form.invoiceNumber}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                invoiceNumber: event.target.value
                                            }))
                                        }
                                    />
                                </div>
                            </div>

                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5 className="fw-bold mb-0">
                                    Purchase Items
                                </h5>

                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={addItem}
                                >
                                    <FaPlus className="me-1" />
                                    Add Item
                                </button>
                            </div>

                            {form.items.map((item, index) => (
                                <div
                                    className="border rounded p-3 mb-3"
                                    key={index}
                                >
                                    <div className="row g-3 align-items-end">
                                        <div className="col-md-4">
                                            <label className="form-label">
                                                Inventory Item *
                                            </label>

                                            <select
                                                className="form-select"
                                                value={item.inventory}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "inventory",
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Select Item
                                                </option>

                                                {inventory
                                                    .filter((entry) => entry.isActive)
                                                    .map((entry) => (
                                                        <option
                                                            key={entry._id}
                                                            value={entry._id}
                                                        >
                                                            {entry.itemName} ({entry.unit})
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>

                                        <div className="col-md-2">
                                            <label className="form-label">
                                                Quantity *
                                            </label>

                                            <input
                                                type="number"
                                                min="0.001"
                                                step="0.001"
                                                className="form-control"
                                                value={item.quantity}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "quantity",
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="col-md-2">
                                            <label className="form-label">
                                                Price *
                                            </label>

                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                className="form-control"
                                                value={item.purchasePrice}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "purchasePrice",
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="col-md-2">
                                            <label className="form-label">
                                                GST %
                                            </label>

                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                className="form-control"
                                                value={item.gstPercentage}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "gstPercentage",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="col-md-2">
                                            <label className="form-label">
                                                Total
                                            </label>

                                            <div className="form-control bg-light">
                                                {formatCurrency(
                                                    calculateItemTotal(item)
                                                )}
                                            </div>
                                        </div>

                                        {form.items.length > 1 && (
                                            <div className="col-12 text-end">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() =>
                                                        removeItem(index)
                                                    }
                                                >
                                                    <FaTrash className="me-1" />
                                                    Remove Item
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}

                            <div className="row g-3 mt-2">
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Discount (₹)
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-control"
                                        value={form.discount}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                discount: event.target.value
                                            }))
                                        }
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Paid Amount (₹)
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        max={grandTotal}
                                        className="form-control"
                                        value={form.paidAmount}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                paidAmount: event.target.value
                                            }))
                                        }
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Payment Method
                                    </label>

                                    <select
                                        className="form-select"
                                        value={form.paymentMethod}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                paymentMethod: event.target.value
                                            }))
                                        }
                                    >
                                        <option value="Cash">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="Card">Card</option>
                                        <option value="Bank Transfer">
                                            Bank Transfer
                                        </option>
                                        <option value="Cheque">Cheque</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div className="col-12">
                                    <label className="form-label">
                                        Notes
                                    </label>

                                    <textarea
                                        className="form-control"
                                        rows="2"
                                        value={form.notes}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                notes: event.target.value
                                            }))
                                        }
                                    />
                                </div>
                            </div>

                            <div className="card bg-light border-0 mt-4">
                                <div className="card-body">
                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Subtotal</span>
                                        <strong>{formatCurrency(subtotal)}</strong>
                                    </div>

                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Total GST</span>
                                        <strong>{formatCurrency(totalGST)}</strong>
                                    </div>

                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Discount</span>
                                        <strong>
                                            {formatCurrency(form.discount)}
                                        </strong>
                                    </div>

                                    <hr />

                                    <div className="d-flex justify-content-between">
                                        <h5 className="fw-bold mb-0">
                                            Grand Total
                                        </h5>

                                        <h5 className="fw-bold mb-0">
                                            {formatCurrency(grandTotal)}
                                        </h5>
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex justify-content-end gap-2 mt-4">
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : "Save Purchase"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    {loading ? (
                        <div className="text-center py-5">
                            Loading purchases...
                        </div>
                    ) : purchases.length === 0 ? (
                        <div className="text-center py-5">
                            <FaShoppingCart
                                size={35}
                                className="text-muted mb-3"
                            />
                            <h5>No purchases found</h5>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Purchase Number</th>
                                        <th>Supplier</th>
                                        <th>Date</th>
                                        <th>Grand Total</th>
                                        <th>Paid</th>
                                        <th>Due</th>
                                        <th>Payment Status</th>
                                        <th>Purchase Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {purchases.map((purchase) => (
                                        <tr key={purchase._id}>
                                            <td className="fw-semibold">
                                                {purchase.purchaseNumber}
                                            </td>

                                            <td>
                                                {purchase.supplier?.supplierName ||
                                                    "—"}
                                            </td>

                                            <td>
                                                {purchase.purchaseDate
                                                    ? new Date(
                                                        purchase.purchaseDate
                                                    ).toLocaleDateString("en-IN")
                                                    : "—"}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    purchase.grandTotal
                                                )}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    purchase.paidAmount
                                                )}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    purchase.dueAmount
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${purchase.paymentStatus === "Paid"
                                                        ? "bg-success"
                                                        : purchase.paymentStatus === "Partially Paid"
                                                            ? "bg-warning text-dark"
                                                            : "bg-danger"
                                                        }`}
                                                >
                                                    {purchase.paymentStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${purchase.purchaseStatus === "Received"
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                        }`}
                                                >
                                                    {purchase.purchaseStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary me-1"
                                                    title="View Details"
                                                    onClick={() =>
                                                        handleViewPurchase(
                                                            purchase._id
                                                        )
                                                    }
                                                >
                                                    <FaEye />
                                                </button>

                                                {purchase.purchaseStatus === "Received" &&
                                                    Number(purchase.dueAmount) > 0 && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-success me-1"
                                                            title="Add Payment"
                                                            onClick={() =>
                                                                handleOpenPayment(
                                                                    purchase
                                                                )
                                                            }
                                                        >
                                                            <FaMoneyBillWave />
                                                        </button>
                                                    )}

                                                {purchase.purchaseStatus === "Received" &&
                                                    Number(purchase.paidAmount) === 0 && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-danger"
                                                            title="Cancel Purchase"
                                                            onClick={() =>
                                                                handleCancelPurchase(
                                                                    purchase
                                                                )
                                                            }
                                                        >
                                                            <FaBan />
                                                        </button>
                                                    )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {showDetails && selectedPurchase && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    style={{ background: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    Purchase Details
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => {
                                        setShowDetails(false);
                                        setSelectedPurchase(null);
                                    }}
                                />
                            </div>

                            <div className="modal-body">
                                <p>
                                    <strong>Purchase Number:</strong>{" "}
                                    {selectedPurchase.purchaseNumber}
                                </p>

                                <p>
                                    <strong>Supplier:</strong>{" "}
                                    {selectedPurchase.supplier?.supplierName || "—"}
                                </p>

                                <p>
                                    <strong>Invoice Number:</strong>{" "}
                                    {selectedPurchase.invoiceNumber || "—"}
                                </p>

                                <div className="table-responsive">
                                    <table className="table table-bordered">
                                        <thead>
                                            <tr>
                                                <th>Item</th>
                                                <th>Quantity</th>
                                                <th>Price</th>
                                                <th>GST</th>
                                                <th>Total</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {(selectedPurchase.items || []).map(
                                                (item, index) => (
                                                    <tr key={item._id || index}>
                                                        <td>
                                                            {item.itemName ||
                                                                item.inventory?.itemName ||
                                                                "—"}
                                                        </td>

                                                        <td>
                                                            {item.quantity} {item.unit}
                                                        </td>

                                                        <td>
                                                            {formatCurrency(
                                                                item.purchasePrice
                                                            )}
                                                        </td>

                                                        <td>
                                                            {Number(
                                                                item.gstPercentage || 0
                                                            )}%
                                                        </td>

                                                        <td>
                                                            {formatCurrency(
                                                                item.totalAmount
                                                            )}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="text-end">
                                    <p>
                                        Subtotal:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.subtotal
                                            )}
                                        </strong>
                                    </p>

                                    <p>
                                        GST:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.totalGST
                                            )}
                                        </strong>
                                    </p>

                                    <p>
                                        Grand Total:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.grandTotal
                                            )}
                                        </strong>
                                    </p>

                                    <p>
                                        Paid:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.paidAmount
                                            )}
                                        </strong>
                                    </p>

                                    <p>
                                        Due:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.dueAmount
                                            )}
                                        </strong>
                                    </p>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        setShowDetails(false);
                                        setSelectedPurchase(null);
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showPayment && selectedPurchase && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    style={{ background: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handlePayment}>
                                <div className="modal-header">
                                    <h5 className="modal-title fw-bold">
                                        Add Purchase Payment
                                    </h5>

                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() => {
                                            setShowPayment(false);
                                            setSelectedPurchase(null);
                                        }}
                                    />
                                </div>

                                <div className="modal-body">
                                    <p>
                                        Purchase:{" "}
                                        <strong>
                                            {selectedPurchase.purchaseNumber}
                                        </strong>
                                    </p>

                                    <p>
                                        Due Amount:{" "}
                                        <strong>
                                            {formatCurrency(
                                                selectedPurchase.dueAmount
                                            )}
                                        </strong>
                                    </p>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Payment Amount *
                                        </label>

                                        <input
                                            type="number"
                                            min="0.01"
                                            max={selectedPurchase.dueAmount}
                                            step="0.01"
                                            className="form-control"
                                            value={paymentForm.amount}
                                            onChange={(event) =>
                                                setPaymentForm((previous) => ({
                                                    ...previous,
                                                    amount: event.target.value
                                                }))
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Payment Method *
                                        </label>

                                        <select
                                            className="form-select"
                                            value={paymentForm.paymentMethod}
                                            onChange={(event) =>
                                                setPaymentForm((previous) => ({
                                                    ...previous,
                                                    paymentMethod: event.target.value
                                                }))
                                            }
                                        >
                                            <option value="Cash">Cash</option>
                                            <option value="UPI">UPI</option>
                                            <option value="Card">Card</option>
                                            <option value="Bank Transfer">
                                                Bank Transfer
                                            </option>
                                            <option value="Cheque">Cheque</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() => {
                                            setShowPayment(false);
                                            setSelectedPurchase(null);
                                        }}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={saving}
                                    >
                                        {saving
                                            ? "Processing..."
                                            : "Save Payment"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PurchaseManagement;