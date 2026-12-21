import { useCallback, useEffect, useMemo, useState } from "react";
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
    FaUtensils,
    FaChair,
    FaShoppingCart,
    FaRupeeSign,
    FaSyncAlt,
    FaFileExcel,
    FaFilePdf
} from "react-icons/fa";

import { fetchManagerDashboard } from "../../redux/slices/dashboardSlice";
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

const initialFilters = {
    dateRange: "all",
    from: "",
    to: "",
    status: "",
    orderType: "",
    paymentStatus: "",
    paymentMethod: "",
    employeeId: "",
    dishId: "",
    tableId: ""
};

const escapeCSV = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

function ManagerDashboard() {
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const {
        managerData,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.dashboard);

    const [filters, setFilters] = useState(initialFilters);
    const [chartType, setChartType] = useState("daily");

    const loadDashboard = useCallback((currentFilters) => {
        const params = Object.fromEntries(
            Object.entries(currentFilters).filter(
                ([key, value]) =>
                    value !== "" &&
                    !(key === "dateRange" && value === "all")
            )
        );

        dispatch(fetchManagerDashboard(params));
    }, [dispatch]);

    useEffect(() => {
        loadDashboard(initialFilters);
    }, [loadDashboard]);

    const updateFilter = (name, value) => {
        const updatedFilters = {
            ...filters,
            [name]: value
        };

        if (name === "dateRange" && value !== "custom") {
            updatedFilters.from = "";
            updatedFilters.to = "";
        }

        setFilters(updatedFilters);

        if (name !== "from" && name !== "to") {
            loadDashboard(updatedFilters);
        }
    };

    const applyCustomDates = () => {
        if (!filters.from || !filters.to) {
            window.alert("Please select both start and end dates.");
            return;
        }

        if (filters.from > filters.to) {
            window.alert("Start date cannot be after end date.");
            return;
        }

        loadDashboard(filters);
    };

    const resetFilters = () => {
        setFilters(initialFilters);
        loadDashboard(initialFilters);
    };

    const data = managerData || {};
    const stats = data.stats || {};
    const tableStats = data.tableStats || {};
    const orderStats = data.orderStats || {};
    const charts = data.charts || EMPTY_OBJECT;
    const filterOptions = data.filterOptions || {};

    const popularDishes = data.popularDishes || [];
    const profitableDishes = data.mostProfitableDishes || [];
    const employeePerformance = data.employeePerformance || [];
    const tablePerformance = data.tablePerformance || [];
    const recentOrders = data.recentOrders || [];

    const chartItems = charts[`${chartType}Revenue`] || EMPTY_ARRAY;

    const chartData = useMemo(() => ({
        labels: chartItems.map((item) => item.date),
        datasets: [
            {
                label: "Revenue",
                data: chartItems.map((item) => item.revenue),
                borderColor: "#1c0770",
                backgroundColor: "rgba(28, 7, 112, 0.10)",
                fill: true,
                tension: 0.35,
                pointRadius: 4,
                pointHoverRadius: 6
            }
        ]
    }), [chartItems]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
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
                }
            },
            x: {
                grid: { display: false }
            }
        }
    };

    const statistics = [
        {
            title: "Total Revenue",
            value: formatCurrency(stats.totalRevenue || 0),
            icon: FaRupeeSign,
            color: "purple"
        },
        {
            title: "Total Orders",
            value: stats.totalOrders || 0,
            icon: FaShoppingCart,
            color: "red"
        },
        {
            title: "Total Employees",
            value: stats.totalEmployees || 0,
            icon: FaUsers,
            color: "blue"
        },
        {
            title: "Total Dishes",
            value: stats.totalDishes || 0,
            icon: FaUtensils,
            color: "orange"
        },
        {
            title: "Total Tables",
            value: stats.totalTables || 0,
            icon: FaChair,
            color: "green"
        },
        {
            title: "Paid Orders",
            value: stats.totalPayments || 0,
            icon: FaRupeeSign,
            color: "purple"
        }
    ];

    const exportCSV = () => {
        const rows = [
            ["Restaurant POS Dashboard Report"],
            ["Generated At", new Date().toLocaleString()],
            [],
            ["Summary"],
            ["Total Revenue", stats.totalRevenue || 0],
            ["Total Orders", stats.totalOrders || 0],
            ["Total Employees", stats.totalEmployees || 0],
            ["Total Dishes", stats.totalDishes || 0],
            ["Total Tables", stats.totalTables || 0],
            [],
            ["Order Statistics"],
            ["Status", "Count"],
            ["Pending", orderStats.pending || 0],
            ["Preparing", orderStats.preparing || 0],
            ["Ready", orderStats.ready || 0],
            ["Completed", orderStats.completed || 0],
            ["Cancelled", orderStats.cancelled || 0],
            ["Paid", orderStats.paid || 0],
            ["Unpaid", orderStats.unpaid || 0],
            [],
            ["Best-Selling Dishes"],
            ["Dish", "Quantity", "Sales"],
            ...popularDishes.map((dish) => [
                dish.dishName,
                dish.totalQuantity,
                dish.totalSales
            ]),
            [],
            ["Most Profitable Dishes"],
            ["Dish", "Quantity", "Sales", "Cost", "Profit"],
            ...profitableDishes.map((dish) => [
                dish.dishName,
                dish.totalQuantity,
                dish.totalSales,
                dish.totalCost,
                dish.profit
            ]),
            [],
            ["Employee Performance"],
            ["Employee", "Orders", "Completed", "Cancelled", "Revenue"],
            ...employeePerformance.map((employee) => [
                employee.employeeName,
                employee.totalOrders,
                employee.completedOrders,
                employee.cancelledOrders,
                employee.revenue
            ]),
            [],
            ["Table Performance"],
            ["Table", "Orders", "Completed", "Cancelled", "Revenue"],
            ...tablePerformance.map((table) => [
                table.tableNumber,
                table.totalOrders,
                table.completedOrders,
                table.cancelledOrders,
                table.revenue
            ]),
            [],
            ["Recent Orders"],
            [
                "Order ID",
                "Employee",
                "Table",
                "Order Type",
                "Status",
                "Payment",
                "Amount",
                "Date"
            ],
            ...recentOrders.map((order) => [
                order.orderId,
                order.employee?.name,
                order.table?.tableNumber || order.table?.name,
                order.orderType,
                order.status,
                order.paymentStatus,
                order.totalAmount,
                order.createdAt
            ])
        ];

        const csv = rows
            .map((row) => row.map(escapeCSV).join(","))
            .join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "restaurant-dashboard-report.csv";
        link.click();

        URL.revokeObjectURL(url);
    };

    const exportPDF = () => {
        window.print();
    };

    if (isLoading && !managerData) {
        return <Loader message="Loading manager dashboard..." />;
    }

    if (isError && !managerData) {
        return (
            <EmptyState
                title="Unable to load dashboard"
                message={message || "Unable to load dashboard data."}
                actionLabel="Try Again"
                onAction={() => loadDashboard(filters)}
            />
        );
    }

    if (!managerData) return null;

    return (
        <div className="manager-dashboard">
            <div className="manager-dashboard-heading">
                <div>
                    <h2>Welcome back, {user?.name || "Manager"}</h2>
                    <p>Restaurant performance and business analytics</p>
                </div>

                <div className="dashboard-action-buttons">
                    <button
                        type="button"
                        className="dashboard-refresh-button"
                        onClick={() => loadDashboard(filters)}
                        disabled={isLoading}
                    >
                        <FaSyncAlt />
                        {isLoading ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="dashboard-export-button"
                        onClick={exportCSV}
                    >
                        <FaFileExcel />
                        Export Excel
                    </button>

                    <button
                        type="button"
                        className="dashboard-export-button"
                        onClick={exportPDF}
                    >
                        <FaFilePdf />
                        Export PDF
                    </button>
                </div>
            </div>

            {isError && (
                <div className="dashboard-error-message" role="alert">
                    {message}
                </div>
            )}

            <section className="dashboard-panel dashboard-filters">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Dashboard Filters</h3>
                        <p>Filter reports and analytics</p>
                    </div>
                </div>

                <div className="dashboard-filter-grid">
                    <label>
                        Date Range
                        <select
                            value={filters.dateRange}
                            onChange={(e) =>
                                updateFilter("dateRange", e.target.value)
                            }
                        >
                            <option value="all">All Time</option>
                            <option value="today">Today</option>
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                            <option value="year">This Year</option>
                            <option value="custom">Custom Date</option>
                        </select>
                    </label>

                    <label>
                        Order Status
                        <select
                            value={filters.status}
                            onChange={(e) =>
                                updateFilter("status", e.target.value)
                            }
                        >
                            <option value="">All Statuses</option>
                            {[
                                "Pending",
                                "Preparing",
                                "Ready",
                                "Completed",
                                "Cancelled"
                            ].map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Order Type
                        <select
                            value={filters.orderType}
                            onChange={(e) =>
                                updateFilter("orderType", e.target.value)
                            }
                        >
                            <option value="">All Order Types</option>
                            <option value="Dine-in">Dine-In</option>
                            <option value="Takeaway">Takeaway</option>
                            <option value="Online">Online</option>
                        </select>
                    </label>

                    <label>
                        Payment Status
                        <select
                            value={filters.paymentStatus}
                            onChange={(e) =>
                                updateFilter("paymentStatus", e.target.value)
                            }
                        >
                            <option value="">All Payments</option>
                            <option value="Paid">Paid</option>
                            <option value="Unpaid">Unpaid</option>
                        </select>
                    </label>

                    <label>
                        Payment Method
                        <select
                            value={filters.paymentMethod}
                            onChange={(e) =>
                                updateFilter("paymentMethod", e.target.value)
                            }
                        >
                            <option value="">All Methods</option>
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                        </select>
                    </label>

                    <label>
                        Employee
                        <select
                            value={filters.employeeId}
                            onChange={(e) =>
                                updateFilter("employeeId", e.target.value)
                            }
                        >
                            <option value="">All Employees</option>
                            {(filterOptions.employees || []).map((employee) => (
                                <option key={employee._id} value={employee._id}>
                                    {employee.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Dish
                        <select
                            value={filters.dishId}
                            onChange={(e) =>
                                updateFilter("dishId", e.target.value)
                            }
                        >
                            <option value="">All Dishes</option>
                            {(filterOptions.dishes || []).map((dish) => (
                                <option key={dish._id} value={dish._id}>
                                    {dish.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Table
                        <select
                            value={filters.tableId}
                            onChange={(e) =>
                                updateFilter("tableId", e.target.value)
                            }
                        >
                            <option value="">All Tables</option>
                            {(filterOptions.tables || []).map((table) => (
                                <option key={table._id} value={table._id}>
                                    {table.tableNumber || table.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    {filters.dateRange === "custom" && (
                        <>
                            <label>
                                From Date
                                <input
                                    type="date"
                                    value={filters.from}
                                    onChange={(e) =>
                                        updateFilter("from", e.target.value)
                                    }
                                />
                            </label>

                            <label>
                                To Date
                                <input
                                    type="date"
                                    value={filters.to}
                                    min={filters.from || undefined}
                                    onChange={(e) =>
                                        updateFilter("to", e.target.value)
                                    }
                                />
                            </label>

                            <button
                                type="button"
                                className="dashboard-apply-button"
                                onClick={applyCustomDates}
                            >
                                Apply Dates
                            </button>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    className="dashboard-reset-button"
                    onClick={resetFilters}
                >
                    Reset Filters
                </button>
            </section>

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
                            <p>Revenue trends based on selected filters</p>
                        </div>

                        <select
                            className="dashboard-chart-select"
                            value={chartType}
                            onChange={(e) => setChartType(e.target.value)}
                        >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                        </select>
                    </div>

                    {chartItems.length > 0 ? (
                        <div className="dashboard-chart-container">
                            <Line data={chartData} options={chartOptions} />
                        </div>
                    ) : (
                        <p className="dashboard-no-data">
                            No revenue data available.
                        </p>
                    )}
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Table Statistics</h3>
                            <p>Current table availability</p>
                        </div>
                    </div>

                    <div className="table-overview">
                        {[
                            ["Available", tableStats.available],
                            ["Occupied", tableStats.occupied],
                            ["Reserved", tableStats.reserved],
                            ["Cleaning", tableStats.cleaning]
                        ].map(([label, value]) => (
                            <div className="table-overview-item" key={label}>
                                <span>{label}</span>
                                <strong>{value || 0}</strong>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Order Statistics</h3>
                        <p>Order and payment status summary</p>
                    </div>
                </div>

                <div className="order-overview-grid">
                    {[
                        ["Pending", orderStats.pending],
                        ["Preparing", orderStats.preparing],
                        ["Ready", orderStats.ready],
                        ["Completed", orderStats.completed],
                        ["Cancelled", orderStats.cancelled],
                        ["Paid", orderStats.paid],
                        ["Unpaid", orderStats.unpaid]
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
                            <h3>Best-Selling Dishes</h3>
                            <p>Top dishes by quantity sold</p>
                        </div>
                    </div>

                    {popularDishes.length ? (
                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Dish</th>
                                        <th>Quantity</th>
                                        <th>Sales</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {popularDishes.map((dish, index) => (
                                        <tr key={dish.dishId || index}>
                                            <td>{dish.dishName}</td>
                                            <td>{dish.totalQuantity}</td>
                                            <td>
                                                {formatCurrency(dish.totalSales)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="dashboard-no-data">
                            No dish sales available.
                        </p>
                    )}
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h3>Most Profitable Dishes</h3>
                            <p>Top dishes by profit</p>
                        </div>
                    </div>

                    {profitableDishes.length ? (
                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Dish</th>
                                        <th>Sales</th>
                                        <th>Profit</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {profitableDishes.map((dish, index) => (
                                        <tr key={dish.dishId || index}>
                                            <td>{dish.dishName}</td>
                                            <td>
                                                {formatCurrency(dish.totalSales)}
                                            </td>
                                            <td>
                                                {formatCurrency(dish.profit)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="dashboard-no-data">
                            No profit data available.
                        </p>
                    )}
                </section>
            </div>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Employee Performance</h3>
                        <p>Orders and revenue by employee</p>
                    </div>
                </div>

                {employeePerformance.length ? (
                    <div className="dashboard-table-wrapper">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Total Orders</th>
                                    <th>Completed</th>
                                    <th>Cancelled</th>
                                    <th>Paid Orders</th>
                                    <th>Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {employeePerformance.map((employee) => (
                                    <tr key={employee.employeeId}>
                                        <td>{employee.employeeName}</td>
                                        <td>{employee.totalOrders}</td>
                                        <td>{employee.completedOrders}</td>
                                        <td>{employee.cancelledOrders}</td>
                                        <td>{employee.paidOrders}</td>
                                        <td>
                                            {formatCurrency(employee.revenue)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="dashboard-no-data">
                        No employee performance data.
                    </p>
                )}
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Table Performance</h3>
                        <p>Orders and revenue by table</p>
                    </div>
                </div>

                {tablePerformance.length ? (
                    <div className="dashboard-table-wrapper">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Table</th>
                                    <th>Total Orders</th>
                                    <th>Completed</th>
                                    <th>Cancelled</th>
                                    <th>Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tablePerformance.map((table) => (
                                    <tr key={table.tableId}>
                                        <td>
                                            {table.tableNumber}
                                            {table.tableName
                                                ? ` - ${table.tableName}`
                                                : ""}
                                        </td>
                                        <td>{table.totalOrders}</td>
                                        <td>{table.completedOrders}</td>
                                        <td>{table.cancelledOrders}</td>
                                        <td>{formatCurrency(table.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="dashboard-no-data">
                        No table performance data.
                    </p>
                )}
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h3>Recent Orders</h3>
                        <p>Latest orders matching the selected filters</p>
                    </div>
                </div>

                {recentOrders.length ? (
                    <div className="dashboard-table-wrapper">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Employee</th>
                                    <th>Table</th>
                                    <th>Order Type</th>
                                    <th>Amount</th>
                                    <th>Payment</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentOrders.map((order) => (
                                    <tr key={order._id}>
                                        <td>
                                            {order.orderId ||
                                                String(order._id)
                                                    .slice(-8)
                                                    .toUpperCase()}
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
                                            {order.orderType || "Dine-in"}
                                        </td>
                                        <td>
                                            {formatCurrency(
                                                order.totalAmount || 0
                                            )}
                                        </td>
                                        <td>
                                            {order.paymentStatus || "Unpaid"}
                                        </td>
                                        <td>
                                            <StatusBadge
                                                status={
                                                    order.status || "Pending"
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
                    <p className="dashboard-no-data">
                        No recent orders available.
                    </p>
                )}
            </section>
        </div>
    );
}

export default ManagerDashboard;