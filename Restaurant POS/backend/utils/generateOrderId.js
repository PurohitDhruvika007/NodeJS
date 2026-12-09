
import crypto from "crypto";

const generateOrderId = () => {
    const date = new Date();

    const datePart = date.toISOString().slice(0, 10).replace(/-/g, "");

    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();

    return `ORD-${datePart}-${randomPart}`;
};

export default generateOrderId;
