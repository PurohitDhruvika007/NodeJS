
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

import diningSessionService from "../../services/diningSessionService";
import dishService from "../../services/dishService";
import { createOrder } from "../../redux/slices/orderSlice";

import Loader from "../../components/common/Loader";
import "./CreateOrder.css";

const CreateOrder = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isCreating } = useSelector((state) => state.orders);

    const [sessions, setSessions] = useState([]);
    const [dishes, setDishes] = useState([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [cart, setCart] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadData = async () => {
            try {
                setLoading(true);
                setError("");

                const [sessionResponse, dishResponse] = await Promise.all([
                    diningSessionService.getActiveSessions(),
                    dishService.getDishes()
                ]);

                if (!isMounted) return;

                setSessions(
                    sessionResponse.sessions ||
                    sessionResponse.activeSessions ||
                    []
                );

                setDishes(dishResponse.dishes || []);
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load sessions and dishes."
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
    }, []);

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

        setSuccessMessage("");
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

        if (!selectedSession) {
            setError("Please select a dining session.");
            return;
        }

        if (cart.length === 0) {
            setError("Please add at least one dish.");
            return;
        }

        setError("");
        setSuccessMessage("");

        try {
            const createdOrder = await dispatch(
                createOrder({
                    sessionId: selectedSession,
                    items: cart.map((item) => ({
                        dishId: item.dishId,
                        quantity: item.quantity
                    }))
                })
            ).unwrap();

            setSuccessMessage("Order placed successfully!");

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
        }
    };

    if (loading) {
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
                    <p>Select a dining session and add dishes.</p>
                </div>
            </div>

            {error && (
                <div className="order-alert order-alert-error">
                    {error}
                </div>
            )}

            {successMessage && (
                <div className="order-alert order-alert-success">
                    {successMessage}
                </div>
            )}

            <div className="order-session-section">
                <label htmlFor="order-session">
                    Select Dining Session
                </label>

                <select
                    id="order-session"
                    value={selectedSession}
                    onChange={(event) =>
                        setSelectedSession(event.target.value)
                    }
                >
                    <option value="">Choose an active session</option>

                    {sessions.map((session) => (
                        <option key={session._id} value={session._id}>
                            {session.table?.tableNumber
                                ? `Table ${session.table.tableNumber}`
                                : "Table"}{" "}
                            - {session.customerCount || 0} Customers
                        </option>
                    ))}
                </select>

                {sessions.length === 0 && (
                    <p className="order-muted-text">
                        No active dining sessions available.
                    </p>
                )}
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
                            !selectedSession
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
