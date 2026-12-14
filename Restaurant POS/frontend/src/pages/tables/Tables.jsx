
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    FaPlus,
    FaSearch,
    FaUsers,
    FaChair,
    FaCheckCircle,
    FaClock,
    FaBroom,
    FaEdit,
    FaTrash,
    FaSyncAlt,
    FaUtensils
} from "react-icons/fa";

import {
    fetchTables,
    updateTableStatus,
    deleteTable
} from "../../redux/slices/tableSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import StatusBadge from "../../components/common/StatusBadge";

import "./Tables.css";

const STATUS_OPTIONS = [
    "Available",
    "Reserved",
    "Occupied",
    "Cleaning"
];

function Tables() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user } = useSelector((state) => state.auth);

    const {
        tables = [],
        isLoading,
        isError,
        message
    } = useSelector((state) => state.tables);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [sectionFilter, setSectionFilter] = useState("All");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const isManager = user?.role === "Manager";

    useEffect(() => {
        dispatch(fetchTables());
    }, [dispatch]);

    const sections = useMemo(() => {
        return [
            ...new Set(
                tables
                    .map((table) => table.section)
                    .filter(Boolean)
            )
        ].sort();
    }, [tables]);

    const statistics = useMemo(() => ({
        total: tables.length,
        available: tables.filter(
            (table) => table.status === "Available"
        ).length,
        occupied: tables.filter(
            (table) => table.status === "Occupied"
        ).length,
        reserved: tables.filter(
            (table) => table.status === "Reserved"
        ).length,
        cleaning: tables.filter(
            (table) => table.status === "Cleaning"
        ).length
    }), [tables]);

    const filteredTables = useMemo(() => {
        return tables.filter((table) => {
            const searchValue = search.trim().toLowerCase();

            const matchesSearch =
                !searchValue ||
                String(table.tableNumber || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(table.name || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(table.section || "")
                    .toLowerCase()
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "All" ||
                table.status === statusFilter;

            const matchesSection =
                sectionFilter === "All" ||
                table.section === sectionFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesSection
            );
        });
    }, [tables, search, statusFilter, sectionFilter]);

    const handleRefresh = () => {
        dispatch(fetchTables());
    };

    const handleStatusChange = async (table, status) => {
        if (table.status === status) return;

        setActionLoading(true);

        try {
            await dispatch(
                updateTableStatus({
                    id: table._id,
                    status
                })
            ).unwrap();

            await dispatch(fetchTables()).unwrap();
        } catch (error) {
            console.error("Table status update failed:", error);
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget || actionLoading) return;

        setActionLoading(true);

        try {
            await dispatch(
                deleteTable(deleteTarget._id)
            ).unwrap();

            setDeleteTarget(null);

        } catch (error) {
            console.error("Table deletion failed:", error);

        } finally {
            setActionLoading(false);
        }
    };

    const getStatusClass = (status) => {
        return status?.toLowerCase() || "available";
    };

    const getStatusIcon = (status) => {
        const icons = {
            Available: <FaCheckCircle />,
            Reserved: <FaClock />,
            Occupied: <FaUsers />,
            Cleaning: <FaBroom />
        };

        return icons[status] || <FaChair />;
    };

    const canSetStatus = (status) => {
        if (isManager) return true;

        return ["Available", "Cleaning"].includes(status);
    };

    return (
        <div className="tables-page">

            <div className="tables-page-header">
                <div>
                    <span className="tables-eyebrow">
                        RESTAURANT MANAGEMENT
                    </span>

                    <h1>Table Management</h1>

                    <p>
                        Manage restaurant tables, availability and seating status.
                    </p>
                </div>

                <div className="tables-header-actions">

                    <button
                        type="button"
                        className="tables-refresh-btn"
                        onClick={handleRefresh}
                        disabled={isLoading || actionLoading}
                    >
                        <FaSyncAlt />
                        Refresh
                    </button>

                    {isManager && (
                        <button
                            type="button"
                            className="tables-add-btn"
                            onClick={() =>
                                navigate("/manager/tables/add")
                            }
                        >
                            <FaPlus />
                            Add Table
                        </button>
                    )}

                </div>
            </div>

            <div className="tables-statistics">

                <div className="table-stat-card">
                    <div className="table-stat-icon total">
                        <FaChair />
                    </div>
                    <div>
                        <span>Total Tables</span>
                        <h3>{statistics.total}</h3>
                    </div>
                </div>

                <div className="table-stat-card">
                    <div className="table-stat-icon available">
                        <FaCheckCircle />
                    </div>
                    <div>
                        <span>Available</span>
                        <h3>{statistics.available}</h3>
                    </div>
                </div>

                <div className="table-stat-card">
                    <div className="table-stat-icon occupied">
                        <FaUsers />
                    </div>
                    <div>
                        <span>Occupied</span>
                        <h3>{statistics.occupied}</h3>
                    </div>
                </div>

                <div className="table-stat-card">
                    <div className="table-stat-icon reserved">
                        <FaClock />
                    </div>
                    <div>
                        <span>Reserved</span>
                        <h3>{statistics.reserved}</h3>
                    </div>
                </div>

                <div className="table-stat-card">
                    <div className="table-stat-icon cleaning">
                        <FaBroom />
                    </div>
                    <div>
                        <span>Cleaning</span>
                        <h3>{statistics.cleaning}</h3>
                    </div>
                </div>

            </div>

            <div className="tables-content-card">

                <div className="tables-content-header">
                    <div>
                        <h2>Restaurant Tables</h2>

                        <p>
                            {filteredTables.length} table
                            {filteredTables.length !== 1 ? "s" : ""} displayed
                        </p>
                    </div>
                </div>

                <div className="tables-toolbar">

                    <div className="tables-search">
                        <FaSearch />

                        <input
                            type="search"
                            placeholder="Search table, name or section..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(event.target.value)
                        }
                        aria-label="Filter by status"
                    >
                        <option value="All">All Statuses</option>

                        {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sectionFilter}
                        onChange={(event) =>
                            setSectionFilter(event.target.value)
                        }
                        aria-label="Filter by section"
                    >
                        <option value="All">All Sections</option>

                        {sections.map((section) => (
                            <option key={section} value={section}>
                                {section}
                            </option>
                        ))}
                    </select>

                </div>

                {isLoading && tables.length === 0 ? (

                    <div className="tables-loader">
                        <Loader />
                    </div>

                ) : isError && tables.length === 0 ? (

                    <div className="tables-error">
                        <p>{message || "Unable to load tables."}</p>

                        <button
                            onClick={handleRefresh}
                            type="button"
                        >
                            Try Again
                        </button>
                    </div>

                ) : filteredTables.length === 0 ? (

                    <EmptyState
                        title="No tables found"
                        message={
                            tables.length === 0
                                ? "Start by adding your restaurant tables."
                                : "Try changing your search or filters."
                        }
                        actionLabel={
                            isManager && tables.length === 0
                                ? "Add Table"
                                : undefined
                        }
                        onAction={
                            isManager && tables.length === 0
                                ? () => navigate("/manager/tables/add")
                                : undefined
                        }
                        icon={FaChair}
                    />

                ) : (

                    <div className="tables-grid">

                        {filteredTables.map((table) => (

                            <div
                                className={`table-card ${getStatusClass(table.status)}`}
                                key={table._id}
                            >

                                <div className="table-card-top">

                                    <div className="table-card-number">
                                        <FaChair />
                                        <span>
                                            Table {table.tableNumber}
                                        </span>
                                    </div>

                                    <StatusBadge status={table.status} />

                                </div>

                                <div className="table-card-main">

                                    <h3>
                                        {table.name || `Table ${table.tableNumber}`}
                                    </h3>

                                    <div className="table-card-info">

                                        <span>
                                            <FaUsers />
                                            {table.capacity} Seats
                                        </span>

                                        <span>
                                            <FaUtensils />
                                            {table.section || "Main Hall"}
                                        </span>

                                    </div>

                                </div>

                                <div className="table-card-status">

                                    <span className="table-status-label">
                                        {getStatusIcon(table.status)}
                                        Current Status
                                    </span>

                                    <select
                                        value={table.status}
                                        onChange={(event) =>
                                            handleStatusChange(
                                                table,
                                                event.target.value
                                            )
                                        }
                                        disabled={actionLoading}
                                        aria-label={`Change status for table ${table.tableNumber}`}
                                    >

                                        {STATUS_OPTIONS.map((status) => (

                                            <option
                                                key={status}
                                                value={status}
                                                disabled={
                                                    status === "Reserved" ||
                                                    !canSetStatus(status)
                                                }
                                            >
                                                {status}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                {isManager && (

                                    <div className="table-card-actions">

                                        <button
                                            type="button"
                                            className="table-edit-btn"
                                            onClick={() =>
                                                navigate(
                                                    `/manager/tables/edit/${table._id}`
                                                )
                                            }
                                        >
                                            <FaEdit />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="table-delete-btn"
                                            onClick={() =>
                                                setDeleteTarget(table)
                                            }
                                            disabled={
                                                table.status !== "Available" ||
                                                actionLoading
                                            }
                                            title={
                                                table.status !== "Available"
                                                    ? "Only available tables can be deleted"
                                                    : "Delete table"
                                            }
                                        >
                                            <FaTrash />
                                            Delete
                                        </button>

                                    </div>

                                )}

                            </div>

                        ))}

                    </div>

                )}

                {isError && tables.length > 0 && (
                    <p className="tables-inline-error">
                        {message || "An operation could not be completed."}
                    </p>
                )}

            </div>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                title="Delete Table"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete Table ${deleteTarget.tableNumber}? This will deactivate the table.`
                        : ""
                }
                confirmText="Delete"
                cancelText="Cancel"
                onConfirm={handleDelete}
                onCancel={() => {
                    if (!actionLoading) {
                        setDeleteTarget(null);
                    }
                }}
                isLoading={actionLoading}
                variant="danger"
            />

        </div>
    );
}

export default Tables;
