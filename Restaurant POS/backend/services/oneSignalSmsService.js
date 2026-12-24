
const ONESIGNAL_API_URL = "https://api.onesignal.com/notifications";

export const sendOneSignalSms = async ({ phoneNumbers, message }) => {
    const appId = process.env.ONESIGNAL_APP_ID;
    const apiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!appId || !apiKey) {
        throw new Error("OneSignal credentials are not configured.");
    }

    if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
        throw new Error("No SMS recipients provided.");
    }

    if (!message || !message.trim()) {
        throw new Error("SMS message cannot be empty.");
    }

    const formattedNumbers = phoneNumbers.map((phone) => {
        const digits = String(phone).replace(/\D/g, "");

        if (digits.length !== 10) {
            throw new Error(`Invalid Indian mobile number: ${phone}`);
        }

        return `+91${digits}`;
    });

    const response = await fetch(ONESIGNAL_API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Key ${apiKey}`
        },
        body: JSON.stringify({
            app_id: appId,
            target_channel: "sms",
            include_phone_numbers: formattedNumbers,
            contents: {
                en: message.trim()
            }
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.errors
                ? JSON.stringify(data.errors)
                : "OneSignal SMS request failed."
        );
    }

    return data;
};
