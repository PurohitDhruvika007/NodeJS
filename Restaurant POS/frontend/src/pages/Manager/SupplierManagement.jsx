import { useCallback, useEffect, useState } from "react";
import {
    FaPlus,
    FaSearch,
    FaEdit,
    FaTimes,
    FaTruck
} from "react-icons/fa";
import "./SupplierManagement.css";
import supplierService from "../../services/supplierService";

const initialForm = {
    supplierName: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    gstin: "",
    openingBalance: 0,
    notes: ""
};

const SupplierManagement = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadSuppliers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await supplierService.getSuppliers({ search });

            setSuppliers(response.suppliers || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load suppliers."
            );
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        let active = true;

        const fetchSuppliers = async () => {
            try {
                setError("");

                const response = await supplierService.getSuppliers({
                    search
                });

                if (!active) return;

                setSuppliers(response.suppliers || []);
            } catch (err) {
                if (!active) return;

                setError(
                    err.response?.data?.message ||
                    "Unable to load suppliers."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        const request = Promise.resolve().then(fetchSuppliers);

        return () => {
            active = false;
            void request;
        };
    }, [search]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
        setShowForm(false);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...form,
                openingBalance: Number(form.openingBalance)
            };

            if (editingId) {
                await supplierService.updateSupplier(
                    editingId,
                    payload
                );

                setSuccess("Supplier updated successfully.");
            } else {
                await supplierService.createSupplier(payload);

                setSuccess("Supplier created successfully.");
            }

            resetForm();

            await loadSuppliers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save supplier."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (supplier) => {
        setEditingId(supplier._id);

        setForm({
            supplierName: supplier.supplierName || "",
            contactPerson: supplier.contactPerson || "",
            phone: supplier.phone || "",
            email: supplier.email || "",
            address: supplier.address || "",
            gstin: supplier.gstin || "",
            openingBalance: supplier.openingBalance ?? 0,
            notes: supplier.notes || ""
        });

        setShowForm(true);
    };

    const handleStatusChange = async (supplier) => {
        const nextStatus = !supplier.isActive;

        try {
            setError("");
            setSuccess("");

            await supplierService.updateSupplierStatus(
                supplier._id,
                nextStatus
            );

            setSuccess(
                nextStatus
                    ? "Supplier activated successfully."
                    : "Supplier deactivated successfully."
            );

            await loadSuppliers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update supplier status."
            );
        }
    };

    return (
        <div className="container-fluid py-4 supplier-management-page">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">Supplier Management</h3>
                    <p className="text-muted mb-0">
                        Manage your restaurant suppliers.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                        setForm(initialForm);
                        setEditingId(null);
                        setShowForm(true);
                    }}
                >
                    <FaPlus className="me-2" />
                    Add Supplier
                </button>
            </div>

            {error && (
                <div className="alert alert-danger">{error}</div>
            )}

            {success && (
                <div className="alert alert-success">{success}</div>
            )}

            {showForm && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h5 className="fw-bold mb-0">
                            {editingId ? "Edit Supplier" : "Add Supplier"}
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
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Supplier Name *
                                    </label>

                                    <input
                                        className="form-control"
                                        name="supplierName"
                                        value={form.supplierName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Contact Person
                                    </label>

                                    <input
                                        className="form-control"
                                        name="contactPerson"
                                        value={form.contactPerson}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Phone *
                                    </label>

                                    <input
                                        type="tel"
                                        className="form-control"
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        pattern="[0-9]{10}"
                                        maxLength={10}
                                        required
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">Email</label>

                                    <input
                                        type="email"
                                        className="form-control"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">GSTIN</label>

                                    <input
                                        className="form-control"
                                        name="gstin"
                                        value={form.gstin}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Opening Balance (₹)
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-control"
                                        name="openingBalance"
                                        value={form.openingBalance}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">Address</label>

                                    <textarea
                                        className="form-control"
                                        rows="2"
                                        name="address"
                                        value={form.address}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">Notes</label>

                                    <textarea
                                        className="form-control"
                                        rows="2"
                                        name="notes"
                                        value={form.notes}
                                        onChange={handleChange}
                                    />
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
                                    {saving ? "Saving..." : "Save Supplier"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    <div
                        className="input-group mb-3"
                        style={{ maxWidth: "400px" }}
                    >
                        <span className="input-group-text">
                            <FaSearch />
                        </span>

                        <input
                            className="form-control"
                            placeholder="Search suppliers..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    {loading ? (
                        <div className="text-center py-5">
                            Loading suppliers...
                        </div>
                    ) : suppliers.length === 0 ? (
                        <div className="text-center py-5">
                            <FaTruck
                                size={35}
                                className="text-muted mb-3"
                            />
                            <h5>No suppliers found</h5>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Supplier</th>
                                        <th>Contact Person</th>
                                        <th>Phone</th>
                                        <th>Email</th>
                                        <th>Opening Balance</th>
                                        <th>Status</th>
                                        <th className="text-end">Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {suppliers.map((supplier) => (
                                        <tr key={supplier._id}>
                                            <td className="fw-semibold">
                                                {supplier.supplierName}
                                            </td>

                                            <td>
                                                {supplier.contactPerson || "—"}
                                            </td>

                                            <td>{supplier.phone}</td>

                                            <td>{supplier.email || "—"}</td>

                                            <td>
                                                ₹{Number(
                                                    supplier.openingBalance || 0
                                                ).toFixed(2)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${supplier.isActive
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                        }`}
                                                >
                                                    {supplier.isActive
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td className="text-end">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary me-2"
                                                    onClick={() =>
                                                        handleEdit(supplier)
                                                    }
                                                    title="Edit"
                                                >
                                                    <FaEdit />
                                                </button>

                                                <button
                                                    type="button"
                                                    className={`btn btn-sm ${supplier.isActive
                                                        ? "btn-outline-danger"
                                                        : "btn-outline-success"
                                                        }`}
                                                    onClick={() =>
                                                        handleStatusChange(supplier)
                                                    }
                                                >
                                                    {supplier.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SupplierManagement;