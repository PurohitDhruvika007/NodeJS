
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaArrowLeft,
    FaPlus,
    FaMinus,
    FaShoppingCart,
    FaTrash
} from "react-icons/fa";

import { fetchTables } from "../../redux/slices/tableSlice";
import dishService from "../../services/dishService";
import { createOrder } from "../../redux/slices/orderSlice";

import Loader from "../../components/common/Loader";
import "./CreateOrder.css";

const CreateOrder = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { tables, isLoading: tablesLoading } = useSelector(
        (state) => state.tables
    );

    const { isCreating } = useSelector((state) => state.orders);

    const [dishes, setDishes] = useState([]);
    const [selectedTable, setSelectedTable] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerCount, setCustomerCount] = useState(1);

    const [cart, setCart] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadData = async () => {
            try {
                setLoading(true);
                setError("");

                const [tableResponse, dishResponse] = await Promise.all([
                    dispatch(fetchTables()).unwrap(),
                    dishService.getDishes()
                ]);

                if (!isMounted) return;

                setDishes(dishResponse.dishes || []);

                const availableTables = (
                    tableResponse.tables || []
                ).filter(
                    (table) =>
                        table.isActive !== false &&
                        ["Available", "Reserved", "Occupied"].includes(
                            table.status
                        )
                );

                if (availableTables.length === 1) {
                    setSelectedTable(availableTables[0]._id);
                }
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load tables and dishes."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            isMounted = false;
        };
    }, [dispatch]);

    const usableTables = useMemo(
        () =>
            tables.filter(
                (table) =>
                    table.isActive !== false &&
                    ["Available", "Reserved", "Occupied"].includes(
                        table.status
                    )
            ),
        [tables]
    );

    const selectedTableData = usableTables.find(
        (table) => table._id === selectedTable
    );

    const filteredDishes = useMemo(() => {
        const searchText = search.toLowerCase().trim();

        return dishes.filter((dish) =>
            `${dish.name || ""} ${dish.description || ""}`
                .toLowerCase()
                .includes(searchText)
        );
    }, [dishes, search]);

    const addToCart = (dish) => {
        if (!dish.isAvailable) return;

        setError("");

        setCart((previousCart) => {
            const existingItem = previousCart.find(
                (item) => item.dishId === dish._id
            );

            if (existingItem) {
                return previousCart.map((item) =>
                    item.dishId === dish._id
                        ? {
                            ...item,
                            quantity: Math.min(item.quantity + 1, 100)
                        }
                        : item
                );
            }

            return [
                ...previousCart,
                {
                    dishId: dish._id,
                    name: dish.name,
                    price: Number(dish.price),
                    gstRate: Number(dish.gstRate || 0),
                    quantity: 1
                }
            ];
        });
    };

    const updateQuantity = (dishId, change) => {
        setCart((previousCart) =>
            previousCart
                .map((item) =>
                    item.dishId === dishId
                        ? {
                            ...item,
                            quantity: Math.min(
                                100,
                                Math.max(0, item.quantity + change)
                            )
                        }
                        : item
                )
                .filter((item) => item.quantity > 0)
        );
    };

    const removeFromCart = (dishId) => {
        setCart((previousCart) =>
            previousCart.filter((item) => item.dishId !== dishId)
        );
    };

    const subtotal = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const gstAmount = cart.reduce(
        (total, item) =>
            total +
            (item.price * item.quantity * item.gstRate) / 100,
        0
    );

    const totalAmount = subtotal + gstAmount;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!selectedTable) {
            setError("Please select a table.");
            return;
        }

        if (!selectedTableData) {
            setError("Selected table is no longer available.");
            return;
        }

        if (customerCount < 1) {
            setError("Customer count must be at least 1.");
            return;
        }

        if (
            selectedTableData.capacity &&
            customerCount > selectedTableData.capacity
        ) {
            setError(
                `This table can accommodate only ${selectedTableData.capacity} customers.`
            );
            return;
        }

        if (cart.length === 0) {
            setError("Please add at least one dish.");
            return;
        }

        try {
            const createdOrder = await dispatch(
                createOrder({
                    tableId: selectedTable,
                    customerName: customerName.trim(),
                    customerPhone: customerPhone.trim(),
                    customerCount: Number(customerCount),
                    items: cart.map((item) => ({
                        dishId: item.dishId,
                        quantity: item.quantity
                    }))
                })
            ).unwrap();

            const orderId = createdOrder?._id;

            if (orderId) {
                navigate(`/employee/orders/${orderId}`);
            } else {
                navigate("/employee/orders");
            }
        } catch (err) {
            setError(
                typeof err === "string"
                    ? err
                    : "Unable to place the order."
            );

            dispatch(fetchTables());
        }
    };

    if (loading || tablesLoading) {
        return <Loader />;
    }

    return (
        <div className="create-order-page">
            <div className="create-order-header">
                <button
                    type="button"
                    className="order-back-btn"
                    onClick={() => navigate(-1)}
                >
                    <FaArrowLeft />
                </button>

                <div>
                    <h1>Create Order</h1>
                    <p>Select a table and add dishes to create an order.</p>
                </div>
            </div>

            {error && (
                <div className="order-alert order-alert-error">
                    {error}
                </div>
            )}

            <section className="order-session-section">
                <label htmlFor="order-table">
                    Select Table
                </label>

                <select
                    id="order-table"
                    value={selectedTable}
                    onChange={(event) =>
                        setSelectedTable(event.target.value)
                    }
                    required
                >
                    <option value="">Choose a table</option>

                    {usableTables.map((table) => (
                        <option key={table._id} value={table._id}>
                            {table.tableNumber || table.name}
                            {" - "}
                            {table.status}
                            {" - Capacity: "}
                            {table.capacity}
                        </option>
                    ))}
                </select>

                {usableTables.length === 0 && (
                    <p className="order-muted-text">
                        No usable tables available.
                    </p>
                )}

                <div className="order-customer-fields">
                    <div>
                        <label htmlFor="customer-name">
                            Customer Name
                        </label>
                        <input
                            id="customer-name"
                            type="text"
                            value={customerName}
                            onChange={(event) =>
                                setCustomerName(event.target.value)
                            }
                            placeholder="Enter customer name"
                            maxLength={100}
                        />
                    </div>

                    <div>
                        <label htmlFor="customer-phone">
                            Customer Phone
                        </label>
                        <input
                            id="customer-phone"
                            type="tel"
                            value={customerPhone}
                            onChange={(event) =>
                                setCustomerPhone(event.target.value)
                            }
                            placeholder="Enter phone number"
                            maxLength={15}
                        />
                    </div>

                    <div>
                        <label htmlFor="customer-count">
                            Number of Customers
                        </label>
                        <input
                            id="customer-count"
                            type="number"
                            min="1"
                            max={selectedTableData?.capacity || 100}
                            value={customerCount}
                            onChange={(event) =>
                                setCustomerCount(
                                    Math.max(1, Number(event.target.value) || 1)
                                )
                            }
                        />
                    </div>
                </div>
            </section>

            <div className="create-order-layout">
                <section className="order-menu-section">
                    <div className="order-section-heading">
                        <div>
                            <h2>Available Dishes</h2>
                            <p>Choose dishes to add to your order.</p>
                        </div>

                        <span className="order-count">
                            {filteredDishes.length} Dishes
                        </span>
                    </div>

                    <input
                        type="search"
                        className="order-search-input"
                        placeholder="Search dishes..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                    {filteredDishes.length === 0 ? (
                        <div className="order-empty-state">
                            <FaShoppingCart />
                            <h3>No dishes found</h3>
                            <p>
                                Try another search or check dish availability.
                            </p>
                        </div>
                    ) : (
                        <div className="order-dishes-grid">
                            {filteredDishes.map((dish) => (
                                <div
                                    className={`order-dish-card ${!dish.isAvailable
                                            ? "order-dish-inactive"
                                            : ""
                                        }`}
                                    key={dish._id}
                                >
                                    <div className="order-dish-image">
                                        {dish.image ? (
                                            <img
                                                src={dish.image}
                                                alt={dish.name}
                                                loading="lazy"
                                                onError={(event) => {
                                                    event.currentTarget.style.display = "none";
                                                }}
                                            />
                                        ) : (
                                            <FaShoppingCart />
                                        )}
                                    </div>

                                    <div className="order-dish-content">
                                        <div className="order-dish-title-row">
                                            <h3>{dish.name}</h3>

                                            <span
                                                className={`order-availability ${dish.isAvailable
                                                        ? "active"
                                                        : "inactive"
                                                    }`}
                                            >
                                                {dish.isAvailable
                                                    ? "Active"
                                                    : "Not Active"}
                                            </span>
                                        </div>

                                        <p className="order-dish-description">
                                            {dish.description ||
                                                "No description available."}
                                        </p>

                                        <div className="order-dish-bottom">
                                            <strong>
                                                ₹{Number(dish.price || 0).toFixed(2)}
                                            </strong>

                                            <button
                                                type="button"
                                                disabled={!dish.isAvailable}
                                                onClick={() => addToCart(dish)}
                                            >
                                                <FaPlus />
                                                Add
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="order-cart-section">
                    <div className="order-cart-heading">
                        <div>
                            <FaShoppingCart />
                            <h2>Your Order</h2>
                        </div>

                        <span>{cart.length} Items</span>
                    </div>

                    {cart.length === 0 ? (
                        <div className="order-cart-empty">
                            <FaShoppingCart />
                            <p>Your cart is empty.</p>
                            <span>Add dishes to get started.</span>
                        </div>
                    ) : (
                        <div className="order-cart-items">
                            {cart.map((item) => (
                                <div
                                    className="order-cart-item"
                                    key={item.dishId}
                                >
                                    <div className="order-cart-item-info">
                                        <h4>{item.name}</h4>
                                        <span>
                                            ₹{item.price.toFixed(2)} each
                                        </span>
                                    </div>

                                    <div className="order-cart-controls">
                                        <button
                                            type="button"
                                            aria-label={`Decrease ${item.name} quantity`}
                                            onClick={() =>
                                                updateQuantity(item.dishId, -1)
                                            }
                                        >
                                            <FaMinus />
                                        </button>

                                        <span>{item.quantity}</span>

                                        <button
                                            type="button"
                                            aria-label={`Increase ${item.name} quantity`}
                                            onClick={() =>
                                                updateQuantity(item.dishId, 1)
                                            }
                                        >
                                            <FaPlus />
                                        </button>
                                    </div>

                                    <strong>
                                        ₹{(
                                            item.price * item.quantity
                                        ).toFixed(2)}
                                    </strong>

                                    <button
                                        type="button"
                                        className="order-remove-btn"
                                        aria-label={`Remove ${item.name}`}
                                        onClick={() =>
                                            removeFromCart(item.dishId)
                                        }
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="order-bill-summary">
                        <div>
                            <span>Subtotal</span>
                            <strong>₹{subtotal.toFixed(2)}</strong>
                        </div>

                        <div>
                            <span>GST</span>
                            <strong>₹{gstAmount.toFixed(2)}</strong>
                        </div>

                        <div className="order-grand-total">
                            <span>Total Amount</span>
                            <strong>₹{totalAmount.toFixed(2)}</strong>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="place-order-btn"
                        disabled={
                            isCreating ||
                            cart.length === 0 ||
                            !selectedTable
                        }
                        onClick={handleSubmit}
                    >
                        {isCreating ? "Placing Order..." : "Place Order"}
                    </button>
                </aside>
            </div>
        </div>
    );
};

export default CreateOrder;
