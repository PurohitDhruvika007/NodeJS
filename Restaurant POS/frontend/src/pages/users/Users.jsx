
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
    const [roleFilter, setRoleFilter] = useState("All");
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        dispatch(fetchUsers());
    }, [dispatch]);

    const getRole = (user) => {
        const role = String(user.role || "Employee").toLowerCase();

        if (role === "manager") return "Manager";
        if (role === "kitchen") return "Kitchen";

        return "Employee";
    };

    const getUserName = (user) => {
        if (user.name) return user.name;
        if (user.fullName) return user.fullName;

        return [user.firstName, user.lastName]
            .filter(Boolean)
            .join(" ") || "Unnamed User";
    };

    const getUserStatus = (user) => {
        if (user.status) return user.status;

        return user.isActive ? "Active" : "Inactive";
    };

    const getInitials = (name) => {
        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    const statistics = useMemo(() => {
        const active = users.filter(
            (user) => user.status === "Active" || user.isActive === true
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
            const name = getUserName(user).toLowerCase();
            const email = user.email?.toLowerCase() || "";
            const phone = String(user.phone || user.phoneNumber || "");
            const role = getRole(user);

            const matchesSearch =
                !searchValue ||
                name.includes(searchValue) ||
                email.includes(searchValue) ||
                phone.includes(searchValue) ||
                role.toLowerCase().includes(searchValue);

            const active =
                user.status === "Active" || user.isActive === true;

            const matchesStatus =
                statusFilter === "All" ||
                (statusFilter === "Active" && active) ||
                (statusFilter === "Inactive" && !active);

            const matchesRole =
                roleFilter === "All" || role === roleFilter;

            return matchesSearch && matchesStatus && matchesRole;
        });
    }, [users, search, statusFilter, roleFilter]);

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

    const handleRoleFilter = (value) => {
        setRoleFilter(value);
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

    return (
        <div className="users-page">
            <div className="users-page-header">
                <div>
                    <span className="users-eyebrow">
                        TEAM MANAGEMENT
                    </span>

                    <h1>Team Management</h1>

                    <p>
                        Manage Managers, Employees and Kitchen accounts.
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
                        Add User
                    </button>
                </div>
            </div>

            <div className="users-statistics">
                <div className="user-stat-card">
                    <div className="user-stat-icon total">
                        <FaUsers />
                    </div>

                    <div>
                        <span>Total Users</span>
                        <h3>{statistics.total}</h3>
                    </div>
                </div>

                <div className="user-stat-card">
                    <div className="user-stat-icon active">
                        <FaUserCheck />
                    </div>

                    <div>
                        <span>Active Users</span>
                        <h3>{statistics.active}</h3>
                    </div>
                </div>

                <div className="user-stat-card">
                    <div className="user-stat-icon inactive">
                        <FaUserTimes />
                    </div>

                    <div>
                        <span>Inactive Users</span>
                        <h3>{statistics.inactive}</h3>
                    </div>
                </div>
            </div>

            <div className="users-content-card">
                <div className="users-content-header">
                    <div>
                        <h2>Restaurant Team</h2>

                        <p>
                            {filteredUsers.length} user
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
                        value={roleFilter}
                        onChange={(event) =>
                            handleRoleFilter(event.target.value)
                        }
                        aria-label="Filter users by role"
                    >
                        <option value="All">All Roles</option>
                        <option value="Manager">Manager</option>
                        <option value="Employee">Employee</option>
                        <option value="Kitchen">Kitchen</option>
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            handleStatusFilter(event.target.value)
                        }
                        aria-label="Filter users by status"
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
                        <p>{message || "Unable to load users."}</p>

                        <button
                            type="button"
                            onClick={handleRefresh}
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <EmptyState
                        title="No users found"
                        message={
                            users.length === 0
                                ? "Start by adding your restaurant team members."
                                : "Try changing your search or filters."
                        }
                        actionLabel={
                            users.length === 0 ? "Add User" : undefined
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
                                        <th>User</th>
                                        <th>Contact</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Joined</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedUsers.map((user) => {
                                        const name = getUserName(user);
                                        const status = getUserStatus(user);
                                        const role = getRole(user);

                                        return (
                                            <tr key={user._id}>
                                                <td>
                                                    <div className="user-employee-info">
                                                        <div className="user-avatar">
                                                            {user.profileImage ? (
                                                                <img
                                                                    src={user.profileImage}
                                                                    alt={name}
                                                                />
                                                            ) : (
                                                                getInitials(name)
                                                            )}
                                                        </div>

                                                        <div className="user-employee-name">
                                                            <strong>{name}</strong>

                                                            <span>
                                                                ID: {user._id?.slice(-6) || "—"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="user-contact-info">
                                                        {user.email && (
                                                            <span>
                                                                <FaEnvelope />
                                                                {user.email}
                                                            </span>
                                                        )}

                                                        {(user.phone || user.phoneNumber) && (
                                                            <span>
                                                                <FaPhone />
                                                                {user.phone || user.phoneNumber}
                                                            </span>
                                                        )}

                                                        {!user.email &&
                                                            !user.phone &&
                                                            !user.phoneNumber && (
                                                                <span>—</span>
                                                            )}
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="user-role">
                                                        <FaUserTie />
                                                        {role}
                                                    </span>
                                                </td>

                                                <td>
                                                    <StatusBadge status={status} />
                                                </td>

                                                <td>
                                                    <span className="user-joined-date">
                                                        {user.createdAt
                                                            ? new Date(user.createdAt).toLocaleDateString(
                                                                "en-IN",
                                                                {
                                                                    day: "2-digit",
                                                                    month: "short",
                                                                    year: "numeric"
                                                                }
                                                            )
                                                            : "—"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="user-row-actions">
                                                        <button
                                                            type="button"
                                                            className="user-edit-btn"
                                                            title="Edit User"
                                                            aria-label={`Edit ${name}`}
                                                            onClick={() =>
                                                                navigate(
                                                                    `/manager/employees/edit/${user._id}`
                                                                )
                                                            }
                                                        >
                                                            <FaEdit />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="user-delete-btn"
                                                            title="Delete User"
                                                            aria-label={`Delete ${name}`}
                                                            onClick={() =>
                                                                setDeleteTarget(user)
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
                                {" "}of {filteredUsers.length} users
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
                title="Delete User"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${getUserName(deleteTarget)}? This action cannot be undone.`
                        : ""
                }
                confirmText="Delete User"
                cancelText="Cancel"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                isLoading={actionLoading}
            />
        </div>
    );
}

export default Users;
