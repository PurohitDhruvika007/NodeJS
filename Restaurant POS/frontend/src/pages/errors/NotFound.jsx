
import { Link } from "react-router-dom";

import "./NotFound.css";

function NotFound() {
    return (
        <div className="not-found-page">
            <div className="not-found-content">
                <h1>404</h1>

                <h2>Page Not Found</h2>

                <p>
                    The page you are looking for doesn't exist
                    or may have been moved.
                </p>

                <Link to="/login" className="not-found-button">
                    Back to Login
                </Link>
            </div>
        </div>
    );
}

export default NotFound;
