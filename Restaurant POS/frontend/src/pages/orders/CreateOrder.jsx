
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    FaArrowLeft,
    FaPlus,
    FaMinus,
    FaShoppingCart,
    FaTrash
} from "react-icons/fa";

import dishService from "../../services/dishService";

import { fetchTables } from "../../redux/slices/tableSlice";
import { fetchWaitingList } from "../../redux/slices/waitingListSlice";
import { createOrder } from "../../redux/slices/orderSlice";

import Loader from "../../components/common/Loader";
import "./CreateOrder.css";

const CreateOrder = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const requestedTableId = searchParams.get("tableId") || "";
    const waitingListId = searchParams.get("waitingListId") || "";

    const { user } = useSelector((state) => state.auth);
    const isManager = user?.role === "Manager";

    const basePath = isManager
        ? "/manager/orders"
        : "/employee/orders";

    const { tables = [], isLoading: tablesLoading } = useSelector(
        (state) => state.tables
    );

    const { waitingList = [] } = useSelector(
        (state) => state.waitingList
    );

    const { isCreating } = useSelector(
        (state) => state.orders
    );

    const [dishes, setDishes] = useState([]);
    const [orderType, setOrderType] = useState(
        waitingListId || requestedTableId ? "Dine-in" : "Dine-in"
    );

    const [selectedTable, setSelectedTable] = useState(requestedTableId);
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerCount, setCustomerCount] = useState("1");

    const [customerNameTouched, setCustomerNameTouched] = useState(false);
    const [customerPhoneTouched, setCustomerPhoneTouched] = useState(false);
    const [customerCountTouched, setCustomerCountTouched] = useState(false);

    const [cart, setCart] = useState([]);
    const [search, setSearch] = useState("");
    const [loadingDishes, setLoadingDishes] = useState(true);
    const [error, setError] = useState("");

    const waitingEntry = useMemo(
        () => waitingList.find((entry) => entry._id === waitingListId),
        [waitingList, waitingListId]
    );

    useEffect(() => {
        dispatch(fetchTables());
        dispatch(fetchWaitingList());
    }, [dispatch]);

    useEffect(() => {
        let isMounted = true;

        const loadDishes = async () => {
            try {
                setLoadingDishes(true);
                setError("");

                const response = await dishService.getDishes();

                if (!isMounted) return;

                const dishData = Array.isArray(response)
                    ? response
                    : response?.dishes ||
                    response?.data?.dishes ||
                    response?.data ||
                    [];

                setDishes(Array.isArray(dishData) ? dishData : []);
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load dishes."
                    );
                }
            } finally {
                if (isMounted) setLoadingDishes(false);
            }
        };

        loadDishes();

        return () => {
            isMounted = false;
        };
    }, []);

    const effectiveSelectedTable =
        waitingEntry?.table?._id || selectedTable;

    const effectiveCustomerName = customerNameTouched
        ? customerName
        : waitingEntry?.customerName || customerName;

    const effectiveCustomerPhone = customerPhoneTouched
        ? customerPhone
        : waitingEntry?.customerPhone || customerPhone;

    const effectiveCustomerCount = customerCountTouched
        ? customerCount
        : String(waitingEntry?.customerCount || customerCount);

    const availableTables = useMemo(() => {
        return tables.filter((table) => {
            if (table._id === requestedTableId) {
                return ["Available", "Reserved"].includes(table.status);
            }

            if (
                table._id === effectiveSelectedTable &&
                table.status === "Reserved"
            ) {
                return true;
            }

            return table.status === "Available";
        });
    }, [tables, requestedTableId, effectiveSelectedTable]);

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
                    price: Number(dish.price || 0),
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

    const handleOrderTypeChange = (value) => {
        setOrderType(value);
        setError("");

        if (value === "Takeaway") {
            setSelectedTable("");
        } else if (requestedTableId) {
            setSelectedTable(requestedTableId);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (
            orderType === "Dine-in" &&
            !effectiveSelectedTable
        ) {
            setError("Please select a table.");
            return;
        }

        if (!effectiveCustomerName.trim()) {
            setError("Please enter the customer name.");
            return;
        }

        if (!/^[0-9]{10}$/.test(effectiveCustomerPhone.trim())) {
            setError("Enter a valid 10-digit mobile number.");
            return;
        }

        if (
            !Number.isInteger(Number(effectiveCustomerCount)) ||
            Number(effectiveCustomerCount) < 1
        ) {
            setError("Enter a valid number of customers.");
            return;
        }

        if (cart.length === 0) {
            setError("Please add at least one dish.");
            return;
        }

        let table;

        if (orderType === "Dine-in") {
            table = tables.find(
                (item) => item._id === effectiveSelectedTable
            );

            if (!table) {
                setError("Selected table could not be found.");
                return;
            }

            if (
                Number(effectiveCustomerCount) >
                Number(table.capacity)
            ) {
                setError(
                    `This table can accommodate only ${table.capacity} customers.`
                );
                return;
            }

            if (
                table.status !== "Available" &&
                !(waitingListId && table.status === "Reserved")
            ) {
                setError("Selected table is no longer available.");
                return;
            }
        }

        setError("");

        const orderPayload = {
            orderType,
            customerName: effectiveCustomerName.trim(),
            customerPhone: effectiveCustomerPhone.trim(),
            customerCount: Number(effectiveCustomerCount),
            items: cart.map((item) => ({
                dishId: item.dishId,
                quantity: item.quantity
            }))
        };

        if (orderType === "Dine-in") {
            orderPayload.tableId = effectiveSelectedTable;

            if (waitingListId) {
                orderPayload.waitingListId = waitingListId;
            }
        }

        try {
            const createdOrder = await dispatch(
                createOrder(orderPayload)
            ).unwrap();

            const order =
                createdOrder?.order ||
                createdOrder?.data?.order ||
                createdOrder?.data ||
                createdOrder;

            const orderId = order?._id;

            if (orderId) {
                navigate(`${basePath}/${orderId}`);
            } else {
                navigate(basePath);
            }
        } catch (err) {
            setError(
                typeof err === "string"
                    ? err
                    : err?.message ||
                    "Unable to place the order. Please try again."
            );
        }
    };

    if (loadingDishes || tablesLoading) {
        return <Loader />;
    }

    return (
        <div className="create-order-page">
            <div className="create-order-header">
                <button
                    type="button"
                    className="order-back-btn"
                    onClick={() => navigate(basePath)}
                >
                    <FaArrowLeft />
                </button>

                <div>
                    <h1>Create Order</h1>
                    <p>Select order type, enter customer details and add dishes.</p>
                </div>
            </div>

            {error && (
                <div className="order-alert order-alert-error">
                    {error}
                </div>
            )}

            <div className="order-session-section">
                <label htmlFor="order-type">Order Type</label>

                <select
                    id="order-type"
                    value={orderType}
                    onChange={(event) =>
                        handleOrderTypeChange(event.target.value)
                    }
                    disabled={Boolean(waitingListId)}
                >
                    <option value="Dine-in">Dine-in</option>
                    <option value="Takeaway">Takeaway</option>
                </select>

                {orderType === "Dine-in" && (
                    <>
                        <label htmlFor="order-table">Select Table</label>

                        <select
                            id="order-table"
                            value={effectiveSelectedTable}
                            onChange={(event) =>
                                setSelectedTable(event.target.value)
                            }
                            disabled={Boolean(waitingListId)}
                        >
                            <option value="">
                                Choose an available table
                            </option>

                            {availableTables.map((table) => (
                                <option
                                    key={table._id}
                                    value={table._id}
                                >
                                    Table {table.tableNumber} - {table.capacity} Seats
                                    {table.status === "Reserved"
                                        ? " (Reserved)"
                                        : ""}
                                </option>
                            ))}
                        </select>

                        {waitingListId && (
                            <p className="order-muted-text">
                                Table assigned from the waiting list.
                            </p>
                        )}

                        {!waitingListId && availableTables.length === 0 && (
                            <p className="order-muted-text">
                                No available tables. Please check table availability.
                            </p>
                        )}
                    </>
                )}
            </div>

            <div className="order-session-section">
                <label htmlFor="customer-name">Customer Name</label>

                <input
                    id="customer-name"
                    type="text"
                    value={effectiveCustomerName}
                    onChange={(event) => {
                        setCustomerNameTouched(true);
                        setCustomerName(event.target.value);
                    }}
                    placeholder="Enter customer name"
                    maxLength={80}
                />

                <label htmlFor="customer-phone">Customer Phone</label>

                <input
                    id="customer-phone"
                    type="tel"
                    value={effectiveCustomerPhone}
                    onChange={(event) => {
                        setCustomerPhoneTouched(true);
                        setCustomerPhone(event.target.value);
                    }}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                />

                <label htmlFor="customer-count">Number of Customers</label>

                <input
                    id="customer-count"
                    type="number"
                    min="1"
                    step="1"
                    value={effectiveCustomerCount}
                    onChange={(event) => {
                        setCustomerCountTouched(true);
                        setCustomerCount(event.target.value);
                    }}
                />
            </div>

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
                        onChange={(event) => setSearch(event.target.value)}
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
                            (
                                orderType === "Dine-in" &&
                                !effectiveSelectedTable
                            ) ||
                            !effectiveCustomerName.trim() ||
                            !/^[0-9]{10}$/.test(
                                effectiveCustomerPhone.trim()
                            )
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
