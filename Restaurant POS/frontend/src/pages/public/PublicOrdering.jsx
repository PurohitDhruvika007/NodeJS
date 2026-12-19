
import { useEffect, useMemo, useRef, useState } from "react";
import "./PublicOrdering.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const formatPrice = (price) =>
    `₹${Number(price || 0).toFixed(2)}`;

const getErrorMessage = (data) =>
    data?.message || data?.error || "Something went wrong. Please try again.";

const PublicOrdering = () => {
    const menuScrollRef = useRef(null);

    const [dishes, setDishes] = useState([]);
    const [tables, setTables] = useState([]);
    const [cart, setCart] = useState([]);
    const [restaurantLogo, setRestaurantLogo] = useState("");

    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");

    const [orderType, setOrderType] = useState("Dine-in");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [selectedTable, setSelectedTable] = useState("");
    const [customerCount, setCustomerCount] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [tablesLoading, setTablesLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [checkoutError, setCheckoutError] = useState("");
    const [showCheckout, setShowCheckout] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    // Load public menu.
    useEffect(() => {
        const controller = new AbortController();

        const loadMenu = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/public/menu`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(getErrorMessage(data));
                }

                setDishes(Array.isArray(data.dishes) ? data.dishes : []);
            } catch (err) {
                if (err.name !== "AbortError") {
                    setError(err.message || "Unable to load menu.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        loadMenu();

        return () => controller.abort();
    }, []);

    // Load restaurant logo from public settings.
    useEffect(() => {
        const controller = new AbortController();

        const loadRestaurantLogo = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/settings`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    return;
                }

                const settings = data.settings || data.restaurantSettings || {};

                setRestaurantLogo(
                    settings.logo || settings.logoUrl || ""
                );
            } catch (err) {
                if (err.name !== "AbortError") {
                    console.error("Unable to load restaurant logo:", err);
                }
            }
        };

        loadRestaurantLogo();

        return () => controller.abort();
    }, []);

    // Success popup automatically disappears after 5 seconds.
    useEffect(() => {
        if (!successMessage) return;

        const timer = setTimeout(() => {
            setSuccessMessage("");
        }, 5000);

        return () => clearTimeout(timer);
    }, [successMessage]);

    const loadTables = async () => {
        setTablesLoading(true);

        try {
            const response = await fetch(`${API_URL}/public/tables`);
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(getErrorMessage(data));
            }

            setTables(Array.isArray(data.tables) ? data.tables : []);
        } catch (err) {
            setCheckoutError(
                err.message || "Unable to load available tables."
            );
        } finally {
            setTablesLoading(false);
        }
    };

    const categories = useMemo(() => {
        const categoryMap = new Map();

        dishes.forEach((dish) => {
            if (dish.category?._id) {
                categoryMap.set(dish.category._id, {
                    _id: dish.category._id,
                    name: dish.category.name || "Other"
                });
            }
        });

        return Array.from(categoryMap.values());
    }, [dishes]);

    const filteredDishes = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return dishes.filter((dish) => {
            const categoryId =
                typeof dish.category === "object"
                    ? dish.category?._id
                    : dish.category;

            const matchesCategory =
                selectedCategory === "all" ||
                categoryId === selectedCategory;

            const matchesSearch =
                !searchValue ||
                dish.name?.toLowerCase().includes(searchValue) ||
                dish.description?.toLowerCase().includes(searchValue);

            return matchesCategory && matchesSearch;
        });
    }, [dishes, search, selectedCategory]);

    const availableTables = useMemo(() => {
        return tables.filter(
            (table) =>
                table.status === "Available" &&
                table.isActive !== false &&
                Number(table.capacity) >= Number(customerCount)
        );
    }, [tables, customerCount]);

    const selectedTableDetails = tables.find(
        (table) => table._id === selectedTable
    );

    const cartCount = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const subtotal = cart.reduce(
        (total, item) =>
            total + Number(item.dish.price) * item.quantity,
        0
    );

    const gstAmount = cart.reduce(
        (total, item) =>
            total +
            (
                Number(item.dish.price) *
                item.quantity *
                Number(item.dish.gstRate || 0)
            ) / 100,
        0
    );

    const totalAmount = subtotal + gstAmount;

    const addToCart = (dish) => {
        setSuccessMessage("");

        setCart((previous) => {
            const existing = previous.find(
                (item) => item.dish._id === dish._id
            );

            if (existing) {
                return previous.map((item) =>
                    item.dish._id === dish._id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [...previous, { dish, quantity: 1 }];
        });
    };

    const updateQuantity = (dishId, change) => {
        setCart((previous) =>
            previous
                .map((item) =>
                    item.dish._id === dishId
                        ? {
                            ...item,
                            quantity: item.quantity + change
                        }
                        : item
                )
                .filter((item) => item.quantity > 0)
        );
    };

    const openCheckout = async () => {
        if (!cart.length) {
            window.alert("Please add at least one item.");
            return;
        }

        setCheckoutError("");
        setShowCheckout(true);

        if (orderType === "Dine-in") {
            await loadTables();
        }
    };

    const handleCustomerCountChange = (value) => {
        const count = Number(value);

        setCustomerCount(count);

        if (
            selectedTableDetails &&
            count > Number(selectedTableDetails.capacity)
        ) {
            setSelectedTable("");
            setCheckoutError(
                `This table has only ${selectedTableDetails.capacity} seats. Please select another table.`
            );

            window.alert(
                `This table has only ${selectedTableDetails.capacity} seats. Please select a table with sufficient capacity.`
            );
        } else {
            setCheckoutError("");
        }
    };

    const validateCheckout = () => {
        if (!cart.length) {
            return "Please add at least one item.";
        }

        if (!customerName.trim()) {
            return "Please enter your name.";
        }

        if (!/^[0-9]{10}$/.test(customerPhone)) {
            return "Please enter a valid 10-digit mobile number.";
        }

        if (orderType === "Dine-in") {
            if (!selectedTable) {
                return "Please select an available table.";
            }

            if (
                !Number.isInteger(Number(customerCount)) ||
                Number(customerCount) < 1
            ) {
                return "Please enter a valid customer count.";
            }

            const table = tables.find(
                (item) => item._id === selectedTable
            );

            if (!table || table.status !== "Available") {
                return "This table is no longer available. Please select another table.";
            }

            if (Number(customerCount) > Number(table.capacity)) {
                return `This table has only ${table.capacity} seats.`;
            }
        }

        return "";
    };

    const resetAfterOrder = () => {
        setCart([]);
        setSearch("");
        setSelectedCategory("all");

        setCustomerName("");
        setCustomerPhone("");
        setSelectedTable("");
        setCustomerCount(1);
        setOrderType("Dine-in");

        setShowCheckout(false);
        setCheckoutError("");

        setSuccessMessage("Thank you for your order!");

        if (menuScrollRef.current) {
            menuScrollRef.current.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    };

    const handlePlaceOrder = async (event) => {
        event.preventDefault();

        const validationError = validateCheckout();

        if (validationError) {
            setCheckoutError(validationError);
            window.alert(validationError);
            return;
        }

        setIsSubmitting(true);
        setCheckoutError("");

        try {
            const payload = {
                orderType,
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim(),
                customerCount:
                    orderType === "Dine-in"
                        ? Number(customerCount)
                        : 0,
                tableId:
                    orderType === "Dine-in"
                        ? selectedTable
                        : null,
                items: cart.map((item) => ({
                    dishId: item.dish._id,
                    quantity: item.quantity
                }))
            };

            const response = await fetch(`${API_URL}/public/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(getErrorMessage(data));
            }

            resetAfterOrder();
        } catch (err) {
            setCheckoutError(
                err.message || "Unable to place your order."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="public-order-page">
            <section
                className="public-menu-section"
                ref={menuScrollRef}
            >
                <header className="public-menu-header">
                    <div>
                        <span className="public-eyebrow">
                            FRESHLY PREPARED
                        </span>
                        <h1>Explore Our Menu</h1>
                        <p>
                            Choose your favourites and add them to your cart.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="public-cart-indicator"
                        onClick={() => {
                            if (cart.length) {
                                document
                                    .getElementById("public-right-cart")
                                    ?.scrollIntoView({ behavior: "smooth" });
                            }
                        }}
                    >
                        Cart <span>{cartCount}</span>
                    </button>
                </header>

                {successMessage && (
                    <div
                        role="status"
                        aria-live="polite"
                        style={{
                            position: "fixed",
                            top: "25px",
                            right: "25px",
                            zIndex: 99999,
                            width: "min(420px, calc(100% - 30px))",
                            display: "flex",
                            alignItems: "center",
                            gap: "14px",
                            padding: "18px 20px",
                            background: "#ffffff",
                            border: "1px solid #d8eadf",
                            borderLeft: "5px solid #24965b",
                            borderRadius: "12px",
                            boxShadow: "0 10px 35px rgba(0, 0, 0, 0.14)",
                            color: "#24965b"
                        }}
                    >
                        <i
                            className="bi bi-check-circle-fill"
                            style={{ fontSize: "25px" }}
                        />

                        <div>
                            <strong
                                style={{
                                    display: "block",
                                    color: "#202b25",
                                    fontSize: "15px",
                                    marginBottom: "5px"
                                }}
                            >
                                Order Placed Successfully!
                            </strong>

                            <p
                                style={{
                                    color: "#68746d",
                                    fontSize: "13px",
                                    margin: 0,
                                    lineHeight: 1.5
                                }}
                            >
                                {successMessage}
                            </p>
                        </div>
                    </div>
                )}

                <div className="public-menu-toolbar">
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search dishes..."
                        aria-label="Search dishes"
                    />
                </div>

                <div className="public-category-list">
                    <button
                        type="button"
                        className={selectedCategory === "all" ? "active" : ""}
                        onClick={() => setSelectedCategory("all")}
                    >
                        All Items
                    </button>

                    {categories.map((category) => (
                        <button
                            type="button"
                            key={category._id}
                            className={
                                selectedCategory === category._id
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setSelectedCategory(category._id)
                            }
                        >
                            {category.name}
                        </button>
                    ))}
                </div>

                {isLoading && (
                    <div className="public-state">Loading menu...</div>
                )}

                {!isLoading && error && (
                    <div className="public-state public-error">
                        {error}
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {!isLoading && !error && filteredDishes.length === 0 && (
                    <div className="public-state">
                        No dishes found.
                    </div>
                )}

                {!isLoading && !error && filteredDishes.length > 0 && (
                    <div className="public-dish-grid">
                        {filteredDishes.map((dish) => {
                            const cartItem = cart.find(
                                (item) => item.dish._id === dish._id
                            );

                            return (
                                <article
                                    className="public-dish-card"
                                    key={dish._id}
                                >
                                    <div className="public-dish-image">
                                        {dish.image ? (
                                            <img
                                                src={dish.image}
                                                alt={dish.name}
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="public-no-image">
                                                No Image
                                            </div>
                                        )}
                                    </div>

                                    <div className="public-dish-content">
                                        <span className="public-dish-category">
                                            {dish.category?.name || "Our Menu"}
                                        </span>

                                        <h3>{dish.name}</h3>

                                        <p>
                                            {dish.description ||
                                                "Freshly prepared for you."}
                                        </p>

                                        <div className="public-dish-footer">
                                            <strong>
                                                {formatPrice(dish.price)}
                                            </strong>

                                            {cartItem ? (
                                                <div className="public-quantity-control">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuantity(
                                                                dish._id,
                                                                -1
                                                            )
                                                        }
                                                        aria-label="Decrease quantity"
                                                    >
                                                        −
                                                    </button>

                                                    <span>
                                                        {cartItem.quantity}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuantity(
                                                                dish._id,
                                                                1
                                                            )
                                                        }
                                                        aria-label="Increase quantity"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="public-add-button"
                                                    onClick={() =>
                                                        addToCart(dish)
                                                    }
                                                >
                                                    Add +
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <aside className="public-right-panel">
                {cart.length === 0 ? (
                    <section className="public-empty-cart">
                        <div className="public-empty-cart-icon">
                            {restaurantLogo ? (
                                <img
                                    src={restaurantLogo}
                                    alt="Restaurant Logo"
                                />
                            ) : (
                                <i className="bi bi-cart3" />
                            )}
                        </div>

                        <h2>Your Cart is Empty</h2>

                        <p>
                            No items added yet. Explore our menu and add
                            your favourite dishes to get started.
                        </p>

                        <span className="public-empty-cart-count">
                            0 Items
                        </span>
                    </section>
                ) : (
                    <section
                        className="public-right-cart"
                        id="public-right-cart"
                    >
                        <div className="public-section-heading">
                            <div>
                                <span className="public-eyebrow">
                                    YOUR SELECTION
                                </span>
                                <h2>Your Cart</h2>
                            </div>

                            <span>{cartCount} items</span>
                        </div>

                        <div className="public-cart-items">
                            {cart.map((item) => (
                                <div
                                    className="public-cart-item"
                                    key={item.dish._id}
                                >
                                    <div>
                                        <strong>{item.dish.name}</strong>
                                        <span>
                                            {formatPrice(item.dish.price)}
                                        </span>
                                    </div>

                                    <div className="public-quantity-control">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateQuantity(
                                                    item.dish._id,
                                                    -1
                                                )
                                            }
                                        >
                                            −
                                        </button>

                                        <span>{item.quantity}</span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateQuantity(
                                                    item.dish._id,
                                                    1
                                                )
                                            }
                                        >
                                            +
                                        </button>
                                    </div>

                                    <strong>
                                        {formatPrice(
                                            item.dish.price * item.quantity
                                        )}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="public-cart-total">
                            <span>Subtotal</span>
                            <strong>{formatPrice(subtotal)}</strong>
                        </div>

                        <div className="public-cart-total">
                            <span>GST (estimated)</span>
                            <strong>{formatPrice(gstAmount)}</strong>
                        </div>

                        <div className="public-cart-grand-total">
                            <span>Estimated Total</span>
                            <strong>{formatPrice(totalAmount)}</strong>
                        </div>

                        <p className="public-tax-note">
                            Final taxes and amount will be calculated by the
                            server.
                        </p>

                        <button
                            type="button"
                            className="public-checkout-button"
                            onClick={openCheckout}
                        >
                            Continue to Customer Details
                        </button>
                    </section>
                )}
            </aside>

            {showCheckout && (
                <div className="public-modal-backdrop">
                    <section
                        className="public-checkout-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="public-checkout-title"
                    >
                        <button
                            type="button"
                            className="public-modal-close"
                            onClick={() => setShowCheckout(false)}
                            aria-label="Close checkout"
                        >
                            ×
                        </button>

                        <span className="public-eyebrow">
                            ALMOST THERE
                        </span>

                        <h2 id="public-checkout-title">
                            Customer Details
                        </h2>

                        <div className="public-order-type">
                            <button
                                type="button"
                                className={
                                    orderType === "Dine-in" ? "active" : ""
                                }
                                onClick={() => {
                                    setOrderType("Dine-in");
                                    setCheckoutError("");
                                    loadTables();
                                }}
                            >
                                Dine-in
                            </button>

                            <button
                                type="button"
                                className={
                                    orderType === "Takeaway" ? "active" : ""
                                }
                                onClick={() => {
                                    setOrderType("Takeaway");
                                    setSelectedTable("");
                                    setCheckoutError("");
                                }}
                            >
                                Takeaway
                            </button>
                        </div>

                        <form onSubmit={handlePlaceOrder}>
                            <label>
                                Customer Name
                                <input
                                    type="text"
                                    value={customerName}
                                    onChange={(event) =>
                                        setCustomerName(event.target.value)
                                    }
                                    placeholder="Enter your name"
                                    maxLength={80}
                                    required
                                />
                            </label>

                            <label>
                                Mobile Number
                                <input
                                    type="tel"
                                    inputMode="numeric"
                                    value={customerPhone}
                                    onChange={(event) =>
                                        setCustomerPhone(
                                            event.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 10)
                                        )
                                    }
                                    placeholder="10-digit mobile number"
                                    maxLength={10}
                                    required
                                />
                            </label>

                            {orderType === "Dine-in" && (
                                <>
                                    <label>
                                        Number of Customers
                                        <input
                                            type="number"
                                            min="1"
                                            max="50"
                                            value={customerCount}
                                            onChange={(event) =>
                                                handleCustomerCountChange(
                                                    event.target.value
                                                )
                                            }
                                            required
                                        />
                                    </label>

                                    <label>
                                        Select Table
                                        <select
                                            value={selectedTable}
                                            onChange={(event) => {
                                                const tableId = event.target.value;
                                                const table = tables.find(
                                                    (item) => item._id === tableId
                                                );

                                                if (
                                                    table &&
                                                    Number(customerCount) >
                                                    Number(table.capacity)
                                                ) {
                                                    const message =
                                                        `This table has only ${table.capacity} seats.`;

                                                    setCheckoutError(message);
                                                    window.alert(message);
                                                    return;
                                                }

                                                setSelectedTable(tableId);
                                                setCheckoutError("");
                                            }}
                                            required
                                        >
                                            <option value="">
                                                {tablesLoading
                                                    ? "Loading tables..."
                                                    : "Choose an available table"}
                                            </option>

                                            {availableTables.map((table) => (
                                                <option
                                                    key={table._id}
                                                    value={table._id}
                                                >
                                                    Table {table.tableNumber}
                                                    {" - "}
                                                    {table.capacity} Seats
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    {!tablesLoading &&
                                        availableTables.length === 0 && (
                                            <p className="public-checkout-error">
                                                No available table has enough
                                                seats for this customer count.
                                            </p>
                                        )}
                                </>
                            )}

                            {checkoutError && (
                                <p className="public-checkout-error">
                                    {checkoutError}
                                </p>
                            )}

                            <div className="public-checkout-summary">
                                <span>Estimated total</span>
                                <strong>{formatPrice(totalAmount)}</strong>
                            </div>

                            <button
                                type="submit"
                                className="public-checkout-button"
                                disabled={isSubmitting || tablesLoading}
                            >
                                {isSubmitting
                                    ? "Placing Order..."
                                    : "Place Order"}
                            </button>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
};

export default PublicOrdering;
