
const calculateGST = (amount, gstRate, isInterState = false) => {
    const taxableAmount = Number(amount);
    const rate = Number(gstRate);

    if (
        !Number.isFinite(taxableAmount) ||
        !Number.isFinite(rate) ||
        taxableAmount < 0 ||
        rate < 0
    ) {
        throw new Error("Invalid amount or GST rate");
    }

    const gstAmount = Number(
        ((taxableAmount * rate) / 100).toFixed(2)
    );

    const cgst = isInterState
        ? 0
        : Number((gstAmount / 2).toFixed(2));

    const sgst = isInterState
        ? 0
        : Number((gstAmount - cgst).toFixed(2));

    const igst = isInterState ? gstAmount : 0;

    const totalAmount = Number(
        (taxableAmount + gstAmount).toFixed(2)
    );

    return {
        taxableAmount,
        gstRate: rate,
        gstAmount,
        cgst,
        sgst,
        igst,
        totalAmount
    };
};

export default calculateGST;
