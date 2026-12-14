
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaPlus,
    FaSearch,
    FaUsers,
    FaUserTie,
    FaUserCheck,
    FaUserTimes,
    FaEdit,
    FaTrash,
    FaSyncAlt,
    FaEnvelope,
    FaPhone
} from "react-icons/fa";

import {
    fetchUsers,
    deleteUser
} from "../../redux/slices/userSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import StatusBadge from "../../components/common/StatusBadge";
import Pagination from "../../components/common/Pagination";

import "./Users.css";

const ITEMS_PER_PAGE = 8;

function Users() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        users = [],
        isLoading,
        isError,
        message
    } = useSelector((state) => state.users);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        dispatch(fetchUsers());
    }, [dispatch]);

    const getUserStatus = (user) => {
        if (typeof user.isActive === "boolean") {
            return user.isActive ? "Active" : "Inactive";
        }

        return user.status || "Inactive";
    };

    const statistics = useMemo(() => {
        const active = users.filter(
            (user) => getUserStatus(user) === "Active"
        ).length;

        return {
            total: users.length,
            active,
            inactive: users.length - active
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return users.filter((user) => {
            const name = [
                user.name,
                user.fullName,
                user.firstName,
                user.lastName
            ].filter(Boolean).join(" ").toLowerCase();

            const email = user.email?.toLowerCase() || "";
            const phone = String(user.phone || user.phoneNumber || "");
            const role = user.role?.toLowerCase() || "";

            const matchesSearch =
                !searchValue ||
                name.includes(searchValue) ||
                email.includes(searchValue) ||
                phone.includes(searchValue) ||
                role.includes(searchValue);

            const active = getUserStatus(user) === "Active";

            const matchesStatus =
                statusFilter === "All" ||
                (statusFilter === "Active" && active) ||
                (statusFilter === "Inactive" && !active);

            return matchesSearch && matchesStatus;
        });
    }, [users, search, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / ITEMS_PER_PAGE)
    );

    const currentPage = Math.min(page, totalPages);

    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const handleRefresh = () => {
        dispatch(fetchUsers());
    };

    const handleSearchChange = (value) => {
        setSearch(value);
        setPage(1);
    };

    const handleStatusFilter = (value) => {
        setStatusFilter(value);
        setPage(1);
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        setActionLoading(true);

        try {
            await dispatch(deleteUser(deleteTarget._id)).unwrap();
            setDeleteTarget(null);
        } catch {
            // Redux handles the error state.
        } finally {
            setActionLoading(false);
        }
    };

    const getUserName = (user) => {
        if (user.name) return user.name;

        if (user.fullName) return user.fullName;

        return [user.firstName, user.lastName]
            .filter(Boolean)
            .join(" ") || "Unnamed User";
    };

    const getInitials = (name) => {
        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    return (
        <div className="users-page">

            <div className="users-page-header">
                <div>
                    <span className="users-eyebrow">
                        TEAM MANAGEMENT
                    </span>

                    <h1>Employee Management</h1>

                    <p>
                        Manage restaurant employees and their account details.
                    </p>
                </div>

                <div className="users-header-actions">
                    <button
                        type="button"
                        className="users-refresh-btn"
                        onClick={handleRefresh}
                        disabled={isLoading || actionLoading}
                    >
                        <FaSyncAlt />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="users-add-btn"
                        onClick={() => navigate("/manager/employees/add")}
                    >
                        <FaPlus />
                        Add Employee
                    </button>
                </div>
            </div>

            <div className="users-statistics">

                <div className="user-stat-card">
                    <div className="user-stat-icon total">
                        <FaUsers />
                    </div>

                    <div>
                        <span>Total Employees</span>
                        <h3>{statistics.total}</h3>
                    </div>
                </div>

                <div className="user-stat-card">
                    <div className="user-stat-icon active">
                        <FaUserCheck />
                    </div>

                    <div>
                        <span>Active Employees</span>
                        <h3>{statistics.active}</h3>
                    </div>
                </div>

                <div className="user-stat-card">
                    <div className="user-stat-icon inactive">
                        <FaUserTimes />
                    </div>

                    <div>
                        <span>Inactive Employees</span>
                        <h3>{statistics.inactive}</h3>
                    </div>
                </div>

            </div>

            <div className="users-content-card">

                <div className="users-content-header">
                    <div>
                        <h2>Restaurant Employees</h2>
                        <p>
                            {filteredUsers.length} employee
                            {filteredUsers.length !== 1 ? "s" : ""} found
                        </p>
                    </div>
                </div>

                <div className="users-toolbar">

                    <div className="users-search">
                        <FaSearch />

                        <input
                            type="search"
                            placeholder="Search by name, email, phone or role..."
                            value={search}
                            onChange={(event) =>
                                handleSearchChange(event.target.value)
                            }
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            handleStatusFilter(event.target.value)
                        }
                        aria-label="Filter employees by status"
                    >
                        <option value="All">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                    </select>

                </div>

                {isLoading && users.length === 0 ? (
                    <div className="users-loader">
                        <Loader />
                    </div>
                ) : isError && users.length === 0 ? (
                    <div className="users-error">
                        <p>{message || "Unable to load employees."}</p>

                        <button
                            type="button"
                            onClick={handleRefresh}
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <EmptyState
                        title="No employees found"
                        message={
                            users.length === 0
                                ? "Start by adding your restaurant employees."
                                : "Try changing your search or status filter."
                        }
                        actionLabel={
                            users.length === 0 ? "Add Employee" : undefined
                        }
                        onAction={
                            users.length === 0
                                ? () => navigate("/manager/employees/add")
                                : undefined
                        }
                        icon={FaUsers}
                    />
                ) : (
                    <>
                        <div className="users-table-wrapper">
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Contact</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Joined</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedUsers.map((employee) => {
                                        const name = getUserName(employee);
                                        const status = getUserStatus(employee);

                                        return (
                                            <tr key={employee._id}>
                                                <td>
                                                    <div className="user-employee-info">
                                                        <div className="user-avatar">
                                                            {employee.profileImage ? (
                                                                <img
                                                                    src={employee.profileImage}
                                                                    alt={name}
                                                                />
                                                            ) : (
                                                                getInitials(name)
                                                            )}
                                                        </div>

                                                        <div className="user-employee-name">
                                                            <strong>{name}</strong>
                                                            <span>
                                                                ID: {employee._id?.slice(-6) || "—"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="user-contact-info">
                                                        {employee.email && (
                                                            <span>
                                                                <FaEnvelope />
                                                                {employee.email}
                                                            </span>
                                                        )}

                                                        {(employee.phone || employee.phoneNumber) && (
                                                            <span>
                                                                <FaPhone />
                                                                {employee.phone || employee.phoneNumber}
                                                            </span>
                                                        )}

                                                        {!employee.email &&
                                                            !employee.phone &&
                                                            !employee.phoneNumber && (
                                                                <span>—</span>
                                                            )}
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="user-role">
                                                        <FaUserTie />
                                                        {employee.role || "Employee"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <StatusBadge status={status} />
                                                </td>

                                                <td>
                                                    <span className="user-joined-date">
                                                        {employee.createdAt
                                                            ? new Date(employee.createdAt).toLocaleDateString("en-IN", {
                                                                day: "2-digit",
                                                                month: "short",
                                                                year: "numeric"
                                                            })
                                                            : "—"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="user-row-actions">
                                                        <button
                                                            type="button"
                                                            className="user-edit-btn"
                                                            title="Edit Employee"
                                                            aria-label={`Edit ${name}`}
                                                            onClick={() =>
                                                                navigate(`/manager/employees/edit/${employee._id}`)
                                                            }
                                                        >
                                                            <FaEdit />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="user-delete-btn"
                                                            title="Delete Employee"
                                                            aria-label={`Delete ${name}`}
                                                            onClick={() =>
                                                                setDeleteTarget(employee)
                                                            }
                                                            disabled={actionLoading}
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="users-pagination">
                            <span>
                                Showing{" "}
                                {Math.min(
                                    (currentPage - 1) * ITEMS_PER_PAGE + 1,
                                    filteredUsers.length
                                )}
                                {" "}to{" "}
                                {Math.min(
                                    currentPage * ITEMS_PER_PAGE,
                                    filteredUsers.length
                                )}
                                {" "}of {filteredUsers.length} employees
                            </span>

                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                disabled={isLoading}
                            />
                        </div>
                    </>
                )}

            </div>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                title="Delete Employee"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${getUserName(deleteTarget)}? This action cannot be undone.`
                        : ""
                }
                confirmText="Delete Employee"
                cancelText="Cancel"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                isLoading={actionLoading}
            />

        </div>
    );
}

export default Users;
