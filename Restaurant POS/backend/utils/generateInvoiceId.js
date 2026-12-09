
import crypto from "crypto";

const generateInvoiceId = () => {
    const date = new Date();

    const datePart = date.toISOString().slice(0, 10).replace(/-/g, "");

    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();

    return `INV-${datePart}-${randomPart}`;
};

export default generateInvoiceId;
