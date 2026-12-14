
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
    Filler
} from "chart.js";

import { Line } from "react-chartjs-2";

import {
    FaShoppingCart,
    FaCheckCircle,
    FaClock,
    FaUtensils,
    FaClipboardCheck,
    FaRupeeSign
} from "react-icons/fa";

import {
    fetchEmployeeDashboard
} from "../../redux/slices/dashboardSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

import formatCurrency from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";

import "./EmployeeDashboard.css";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
    Filler
);

function EmployeeDashboard() {
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const {
        employeeData,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.dashboard);

    useEffect(() => {
        dispatch(fetchEmployeeDashboard());
    }, [dispatch]);

    const handleRetry = () => {
        dispatch(fetchEmployeeDashboard());
    };

    if (isLoading && !employeeData) {
        return <Loader message="Loading employee dashboard..." />;
    }

    if (isError && !employeeData) {
        return (
            <EmptyState
                title="Unable to load dashboard"
                message={
                    message ||
                    "Something went wrong while loading your dashboard."
                }
                actionLabel="Try Again"
                onAction={handleRetry}
            />
        );
    }

    if (!employeeData) {
        return null;
    }

    const orders = employeeData.orders || employeeData.orderStats || {};
    const revenue = employeeData.revenue ?? 0;
    const charts = employeeData.charts || {};
    const recentOrders = employeeData.recentOrders || [];

    const dailyRevenue = charts.dailyRevenue || [];

    const chartData = {
        labels: dailyRevenue.map(
            (item) => item._id || item.date || ""
        ),

        datasets: [
            {
                label: "Net Revenue",

                data: dailyRevenue.map(
                    (item) =>
                        item.totalRevenue ?? item.revenue ?? 0
                ),

                borderColor: "#1c0770",
                backgroundColor: "rgba(28, 7, 112, 0.10)",
                fill: true,
                tension: 0.35,
                pointRadius: 4,
                pointHoverRadius: 6
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,

        plugins: {
            legend: {
                display: false
            },

            tooltip: {
                callbacks: {
                    label: (context) =>
                        `Revenue: ${formatCurrency(context.parsed.y)}`
                }
            }
        },

        scales: {
            y: {
                beginAtZero: true,

                ticks: {
                    callback: (value) => `₹${value}`
                },

                grid: {
                    color: "#eeeaf3"
                }
            },

            x: {
                grid: {
                    display: false
                }
            }
        }
    };

    const statistics = [
        {
            title: "Total Orders",
            value: orders.total ?? 0,
            icon: FaShoppingCart,
            color: "purple"
        },
        {
            title: "Completed Orders",
            value: orders.completed ?? 0,
            icon: FaCheckCircle,
            color: "green"
        },
        {
            title: "Pending Orders",
            value: orders.pending ?? 0,
            icon: FaClock,
            color: "orange"
        },
        {
            title: "Preparing Orders",
            value: orders.preparing ?? 0,
            icon: FaUtensils,
            color: "blue"
        },
        {
            title: "Ready Orders",
            value: orders.ready ?? 0,
            icon: FaClipboardCheck,
            color: "green"
        },
        {
            title: "Total Revenue",
            value: formatCurrency(revenue),
            icon: FaRupeeSign,
            color: "purple"
        }
    ];

    const orderOverview = [
        ["Completed", orders.completed],
        ["Pending", orders.pending],
        ["Preparing", orders.preparing],
        ["Ready", orders.ready],
        ["Cancelled", orders.cancelled]
    ];

    return (
        <div className="employee-dashboard">
            <div className="employee-dashboard-heading">
                <div>
                    <h2>
                        Welcome back, {user?.name || "Employee"}
                    </h2>

                    <p>
                        Here's your restaurant activity overview.
                    </p>
                </div>

                <button
                    type="button"
                    className="employee-refresh-button"
                    onClick={handleRetry}
                    disabled={isLoading}
                >
                    {isLoading ? "Refreshing..." : "Refresh Data"}
                </button>
            </div>

            {isError && (
                <div
                    className="employee-dashboard-error"
                    role="alert"
                >
                    {message || "Unable to refresh dashboard data."}
                </div>
            )}

            <div className="employee-statistics">
                {statistics.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            className="employee-stat-card"
                            key={item.title}
                        >
                            <div
                                className={`employee-stat-icon ${item.color}`}
                            >
                                <Icon />
                            </div>

                            <div className="employee-stat-info">
                                <p>{item.title}</p>
                                <h3>{item.value}</h3>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="employee-dashboard-grid">
                <section className="employee-dashboard-panel employee-revenue-panel">
                    <div className="employee-panel-heading">
                        <div>
                            <h3>Revenue Overview</h3>
                            <p>Daily net revenue</p>
                        </div>
                    </div>

                    {dailyRevenue.length > 0 ? (
                        <div className="employee-chart-container">
                            <Line
                                data={chartData}
                                options={chartOptions}
                            />
                        </div>
                    ) : (
                        <EmptyState
                            title="No revenue data"
                            message="Your revenue chart data is not available yet."
                        />
                    )}
                </section>

                <section className="employee-dashboard-panel">
                    <div className="employee-panel-heading">
                        <div>
                            <h3>Order Overview</h3>
                            <p>Your current order status summary</p>
                        </div>
                    </div>

                    <div className="employee-order-overview">
                        {orderOverview.map(([label, value]) => (
                            <div
                                className="employee-order-overview-item"
                                key={label}
                            >
                                <span>{label}</span>
                                <strong>{value ?? 0}</strong>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <section className="employee-dashboard-panel">
                <div className="employee-panel-heading">
                    <div>
                        <h3>Recent Orders</h3>
                        <p>Your latest restaurant orders</p>
                    </div>
                </div>

                {recentOrders.length > 0 ? (
                    <div className="employee-table-wrapper">
                        <table className="employee-dashboard-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Table</th>
                                    <th>Status</th>
                                    <th>Payment Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentOrders.map((order) => (
                                    <tr key={order._id}>
                                        <td>
                                            {order.orderId ||
                                                String(order._id || "")
                                                    .slice(-8)
                                                    .toUpperCase()}
                                        </td>

                                        <td>
                                            {order.table?.tableNumber ||
                                                order.table?.name ||
                                                "—"}
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={order.status || "Pending"}
                                            />
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={
                                                    order.paymentStatus || "Unpaid"
                                                }
                                            />
                                        </td>

                                        <td>
                                            {formatDateTime(order.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="employee-no-data">
                        No recent orders available.
                    </p>
                )}
            </section>
        </div>
    );
}

export default EmployeeDashboard;
