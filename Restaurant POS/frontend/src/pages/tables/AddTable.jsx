
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaChair, FaSave } from "react-icons/fa";

import { createTable } from "../../redux/slices/tableSlice";
import "./AddTable.css";

const initialForm = {
    tableNumber: "",
    name: "",
    capacity: "",
    section: "Main Hall"
};

function AddTable() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading } = useSelector((state) => state.tables);

    const [formData, setFormData] = useState(initialForm);
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: ""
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
            await dispatch(createTable(tableData)).unwrap();
            navigate("/manager/tables");
        } catch (error) {
            setErrors({
                submit: error || "Unable to create table. Please try again."
            });
        }
    };

    return (
        <div className="add-table-page">
            <div className="add-table-header">
                <div>
                    <button
                        type="button"
                        className="add-table-back"
                        onClick={() => navigate("/manager/tables")}
                    >
                        <FaArrowLeft />
                        <span>Back to Tables</span>
                    </button>

                    <h1>Add New Table</h1>
                    <p>Create a new table for your restaurant.</p>
                </div>
            </div>

            <div className="add-table-card">
                <div className="add-table-card-heading">
                    <div className="add-table-heading-icon">
                        <FaChair />
                    </div>

                    <div>
                        <h2>Table Information</h2>
                        <p>Enter the details of the new table.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    {errors.submit && (
                        <div className="add-table-error-message">
                            {errors.submit}
                        </div>
                    )}

                    <div className="add-table-form-grid">
                        <div className="add-table-form-group">
                            <label htmlFor="tableNumber">
                                Table Number <span>*</span>
                            </label>

                            <input
                                id="tableNumber"
                                type="text"
                                name="tableNumber"
                                placeholder="Example: T01"
                                value={formData.tableNumber}
                                onChange={handleChange}
                                maxLength={20}
                                required
                            />

                            {errors.tableNumber && (
                                <small>{errors.tableNumber}</small>
                            )}
                        </div>

                        <div className="add-table-form-group">
                            <label htmlFor="name">
                                Table Name
                            </label>

                            <input
                                id="name"
                                type="text"
                                name="name"
                                placeholder="Example: Family Table"
                                value={formData.name}
                                onChange={handleChange}
                                maxLength={50}
                            />
                        </div>

                        <div className="add-table-form-group">
                            <label htmlFor="capacity">
                                Seating Capacity <span>*</span>
                            </label>

                            <input
                                id="capacity"
                                type="number"
                                name="capacity"
                                placeholder="Example: 4"
                                value={formData.capacity}
                                onChange={handleChange}
                                min="1"
                                step="1"
                                required
                            />

                            {errors.capacity && (
                                <small>{errors.capacity}</small>
                            )}
                        </div>

                        <div className="add-table-form-group">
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
                                <option value="Main Hall">Main Hall</option>
                                <option value="Outdoor">Outdoor</option>
                                <option value="AC Section">AC Section</option>
                                <option value="Private Dining">Private Dining</option>
                            </select>
                        </div>
                    </div>

                    <div className="add-table-note">
                        <strong>Note:</strong> New tables are created with
                        Available status by default.
                    </div>

                    <div className="add-table-actions">
                        <button
                            type="button"
                            className="add-table-cancel-btn"
                            onClick={() => navigate("/manager/tables")}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="add-table-submit-btn"
                            disabled={isLoading}
                        >
                            <FaSave />
                            {isLoading ? "Creating..." : "Create Table"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddTable;
