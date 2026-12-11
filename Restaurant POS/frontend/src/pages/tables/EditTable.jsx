
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaChair, FaSave } from "react-icons/fa";

import {
    fetchTableById,
    updateTable,
    clearSelectedTable
} from "../../redux/slices/tableSlice";

import Loader from "../../components/common/Loader";
import "./EditTable.css";

const sections = [
    "Main Hall",
    "Outdoor",
    "AC Section",
    "Private Dining"
];

function EditTableForm({ table }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading } = useSelector((state) => state.tables);

    const [formData, setFormData] = useState(() => ({
        tableNumber: table.tableNumber || "",
        name: table.name || "",
        capacity: String(table.capacity || ""),
        section: table.section || "Main Hall"
    }));

    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: "",
            submit: ""
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.tableNumber.trim()) {
            newErrors.tableNumber = "Table number is required.";
        }

        if (
            !formData.capacity ||
            !Number.isInteger(Number(formData.capacity)) ||
            Number(formData.capacity) < 1
        ) {
            newErrors.capacity = "Enter a valid capacity of at least 1.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const tableData = {
            tableNumber: formData.tableNumber.trim(),
            name: formData.name.trim(),
            capacity: Number(formData.capacity),
            section: formData.section
        };

        try {
            await dispatch(
                updateTable({
                    id: table._id,
                    tableData
                })
            ).unwrap();

            navigate("/manager/tables");
        } catch (error) {
            setErrors({
                submit: error || "Unable to update table. Please try again."
            });
        }
    };

    return (
        <div className="edit-table-card">
            <div className="edit-table-card-heading">
                <div className="edit-table-heading-icon">
                    <FaChair />
                </div>

                <div>
                    <h2>Table Information</h2>
                    <p>Update the details of this restaurant table.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} noValidate>
                {errors.submit && (
                    <div className="edit-table-error-message">
                        {errors.submit}
                    </div>
                )}

                <div className="edit-table-form-grid">
                    <div className="edit-table-form-group">
                        <label htmlFor="tableNumber">
                            Table Number <span>*</span>
                        </label>

                        <input
                            id="tableNumber"
                            type="text"
                            name="tableNumber"
                            value={formData.tableNumber}
                            onChange={handleChange}
                            maxLength={20}
                            placeholder="Example: T01"
                            required
                        />

                        {errors.tableNumber && (
                            <small>{errors.tableNumber}</small>
                        )}
                    </div>

                    <div className="edit-table-form-group">
                        <label htmlFor="name">
                            Table Name
                        </label>

                        <input
                            id="name"
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            maxLength={50}
                            placeholder="Example: Family Table"
                        />
                    </div>

                    <div className="edit-table-form-group">
                        <label htmlFor="capacity">
                            Seating Capacity <span>*</span>
                        </label>

                        <input
                            id="capacity"
                            type="number"
                            name="capacity"
                            value={formData.capacity}
                            onChange={handleChange}
                            min="1"
                            step="1"
                            placeholder="Example: 4"
                            required
                        />

                        {errors.capacity && (
                            <small>{errors.capacity}</small>
                        )}
                    </div>

                    <div className="edit-table-form-group">
                        <label htmlFor="section">
                            Restaurant Section <span>*</span>
                        </label>

                        <select
                            id="section"
                            name="section"
                            value={formData.section}
                            onChange={handleChange}
                            required
                        >
                            {sections.map((section) => (
                                <option key={section} value={section}>
                                    {section}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="edit-table-note">
                    <strong>Important:</strong> Table status and active
                    dining sessions are managed separately. If a table
                    has an active dining session, its capacity cannot
                    be changed.
                </div>

                <div className="edit-table-actions">
                    <button
                        type="button"
                        className="edit-table-cancel-btn"
                        onClick={() => navigate("/manager/tables")}
                        disabled={isLoading}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="edit-table-submit-btn"
                        disabled={isLoading}
                    >
                        <FaSave />
                        {isLoading ? "Updating..." : "Update Table"}
                    </button>
                </div>
            </form>
        </div>
    );
}

function EditTable() {
    const dispatch = useDispatch();
    const { id } = useParams();

    const {
        selectedTable,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.tables);

    useEffect(() => {
        dispatch(clearSelectedTable());
        dispatch(fetchTableById(id));

        return () => {
            dispatch(clearSelectedTable());
        };
    }, [dispatch, id]);

    return (
        <div className="edit-table-page">
            <div className="edit-table-header">
                <div>
                    <button
                        type="button"
                        className="edit-table-back"
                        onClick={() => window.history.back()}
                    >
                        <FaArrowLeft />
                        <span>Back to Tables</span>
                    </button>

                    <h1>Edit Table</h1>
                    <p>Manage and update your restaurant table details.</p>
                </div>
            </div>

            {isLoading && !selectedTable ? (
                <Loader />
            ) : isError && !selectedTable ? (
                <div className="edit-table-error-state">
                    <h3>Unable to load table</h3>
                    <p>{message || "The requested table could not be found."}</p>

                    <button
                        type="button"
                        onClick={() => dispatch(fetchTableById(id))}
                    >
                        Try Again
                    </button>
                </div>
            ) : selectedTable ? (
                <EditTableForm
                    key={selectedTable._id}
                    table={selectedTable}
                />
            ) : (
                <div className="edit-table-error-state">
                    <h3>Table not found</h3>
                    <p>This table may have been removed or is unavailable.</p>
                </div>
            )}
        </div>
    );
}

export default EditTable;
