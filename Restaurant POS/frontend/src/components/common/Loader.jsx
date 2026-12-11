
import "./Loader.css";

function Loader({ message = "Loading...", fullScreen = false }) {
    return (
        <div
            className={`app-loader ${fullScreen ? "app-loader-fullscreen" : ""}`}
            role="status"
            aria-live="polite"
        >
            <div className="loader-spinner"></div>
            <p>{message}</p>
        </div>
    );
}

export default Loader;
