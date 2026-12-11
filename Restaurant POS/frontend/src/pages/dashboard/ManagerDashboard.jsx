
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
    FaUsers,
    FaUserTie,
    FaUtensils,
    FaChair,
    FaShoppingCart,
    FaRupeeSign
} from "react-icons/fa";

import {
    fetchManagerDashboard
} from "../../redux/slices/dashboardSlice";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

import formatCurrency from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";

import "./ManagerDashboard.css";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
    Filler
);

function ManagerDashboard() {
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const {
        managerData,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.dashboard);

    useEffect(() => {
        dispatch(fetchManagerDashboard());
    }, [dispatch]);

    const handleRetry = () => {
        dispatch(fetchManagerDashboard());
    };

    if (isLoading && !managerData) {
        return <Loader message="Loading manager dashboard..." />;
    }

    if (isError && !managerData) {
        return (
            <EmptyState
                title="Unable to load dashboard"
                message={message || "Something went wrong while loading dashboard data."}
                actionLabel="Try Again"
                onAction={handleRetry}
            />
        );
    }

    if (!managerData) {
        return null;
    }

    const {
        employees = 0,
        managers = 0,
        dishes = 0,
        tables = {},
        orders = {},
        revenue = 0,
        charts = {},
        popularDishes = [],
        employeePerformance = [],
        recentOrders = []
    } = managerData;

    const dailyRevenue = charts.dailyRevenue || [];

    const chartData = {
        labels: dailyRevenue.map((item) => item._id),
        datasets: [
            {
                label: "Net Revenue",
                data: dailyRevenue.map(
                    (item) => item.totalRevenue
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
            title: "Total Employees",
            value: employees,
            icon: FaUsers,
            color: "purple"
        },
        {
            title: "Total Managers",
            value: managers,
            icon: FaUserTie,
            color: "blue"
        },
        {
            title: "Total Dishes",
            value: dishes,
            icon: FaUtensils,
            color: "orange"
        },
        {
            title: "Total Tables",
            value: tables.total || 0,
            icon: FaChair,
            color: "green"
        },
        {
            title: "Total Orders",
            value: orders.total || 0,
            icon: FaShoppingCart,
            color: "red"
        },
        {
            title: "Total Revenue",
            value: formatCurrency(revenue),
            icon: FaRupeeSign,
            color: "purple"
        }
    ];

    return (
        <div className="manager-dashboard">
            <div className="manager-dashboard-heading">
                <div>
                    <h2>Welcome back, {user?.name || "Manager"}</h2>
                    <p>
                        Here's what's happening at your restaurant.
                    </p>
                </div>

                <button
                    type="button"
                    className="dashboard-refresh-button"
                    onClick={handleRetry}
                    disabled={isLoading}
                >
                    {isLoading ? "Refreshing..." : "Refresh Data"}
                </button>
            </div>

            {isError && (
                <div className="dashboard-error-message" role="alert">
                    {message || "Unable to refresh dashboard data."}
                </div>
            )}

            <div className="dashboard-statistics">
                {statistics.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div className="dashboard-stat-card" key={item.title}>
                            <div className={`dashboard-stat-icon ${item.color}`}>
                                <Icon />
                            </div>

                            <div className="dashboard-stat-info">
                                <p>{item.title}</p>
                                <h3>{item.value}</h3>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="dashboard-main-grid">
                <section className="dashboard-panel revenue-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Revenue Overview</h3>
                            <p>Daily net revenue for the last 7 days</p>
                        </div>
                    </div>

                    {dailyRevenue.length > 0 ? (
                        <div className="dashboard-chart-container">
                            <Line
                                data={chartData}
                                options={chartOptions}
                            />
                        </div>
                    ) : (
                        <EmptyState
                            title="No revenue data"
                            message="Revenue chart data is not available yet."
                        />
                    )}
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Table Overview</h3>
                            <p>Current table availability</p>
                        </div>
                    </div>

                    <div className="table-overview">
                        <div className="table-overview-item">
                            <span>Available</span>
                            <strong>{tables.available || 0}</strong>
                        </div>

                        <div className="table-overview-item">
                            <span>Occupied</span>
                            <strong>{tables.occupied || 0}</strong>
                        </div>

                        <div className="table-overview-item">
                            <span>Reserved</span>
                            <strong>{tables.reserved || 0}</strong>
                        </div>

                        <div className="table-overview-item">
                            <span>Cleaning</span>
                            <strong>{tables.cleaning || 0}</strong>
                        </div>
                    </div>
                </section>
            </div>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Order Overview</h3>
                        <p>Current order status summary</p>
                    </div>
                </div>

                <div className="order-overview-grid">
                    {[
                        ["Completed", orders.completed],
                        ["Pending", orders.pending],
                        ["Preparing", orders.preparing],
                        ["Ready", orders.ready],
                        ["Cancelled", orders.cancelled]
                    ].map(([label, value]) => (
                        <div className="order-overview-item" key={label}>
                            <span>{label}</span>
                            <strong>{value || 0}</strong>
                        </div>
                    ))}
                </div>
            </section>

            <div className="dashboard-bottom-grid">
                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Popular Dishes</h3>
                            <p>Top 5 best-selling dishes</p>
                        </div>
                    </div>

                    {popularDishes.length > 0 ? (
                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Dish Name</th>
                                        <th>Quantity</th>
                                        <th>Total Sales</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {popularDishes.map((dish, index) => (
                                        <tr key={`${dish.dishName}-${index}`}>
                                            <td>{dish.dishName}</td>
                                            <td>{dish.totalQuantity}</td>
                                            <td>{formatCurrency(dish.totalSales)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="dashboard-no-data">
                            No popular dishes available.
                        </p>
                    )}
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Employee Performance</h3>
                            <p>Order and revenue summary</p>
                        </div>
                    </div>

                    {employeePerformance.length > 0 ? (
                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Orders</th>
                                        <th>Net Revenue</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {employeePerformance.map((employee) => (
                                        <tr key={employee.employeeId}>
                                            <td>{employee.employeeName}</td>
                                            <td>{employee.totalOrders}</td>
                                            <td>{formatCurrency(employee.netRevenue)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="dashboard-no-data">
                            No employee performance data available.
                        </p>
                    )}
                </section>
            </div>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Recent Orders</h3>
                        <p>Latest 8 restaurant orders</p>
                    </div>
                </div>

                {recentOrders.length > 0 ? (
                    <div className="dashboard-table-wrapper">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Employee</th>
                                    <th>Table</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentOrders.map((order) => (
                                    <tr key={order._id}>
                                        <td>
                                            {String(order._id).slice(-8).toUpperCase()}
                                        </td>

                                        <td>
                                            {order.employee?.name || "—"}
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
                                            {formatDateTime(order.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="dashboard-no-data">
                        No recent orders available.
                    </p>
                )}
            </section>
        </div>
    );
}

export default ManagerDashboard;
