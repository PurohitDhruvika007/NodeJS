
function downloadFile(data, filename, mimeType = "application/octet-stream") {
    if (data === null || data === undefined) {
        throw new Error("No file data provided.");
    }

    if (!filename || typeof filename !== "string") {
        throw new Error("A valid filename is required.");
    }

    const blob = data instanceof Blob
        ? data
        : new Blob([data], { type: mimeType });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

export default downloadFile;
