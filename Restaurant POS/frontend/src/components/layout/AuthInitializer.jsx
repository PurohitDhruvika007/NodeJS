
import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";

import { restoreSession } from "../../redux/slices/authSlice";
import Loader from "../common/Loader";

import "./AuthInitializer.css";

function AuthInitializer({ children }) {
    const dispatch = useDispatch();
    const initialized = useRef(false);
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        if (initialized.current) {
            return;
        }

        initialized.current = true;

        const initializeAuth = async () => {
            try {
                await dispatch(restoreSession());
            } finally {
                setIsChecking(false);
            }
        };

        initializeAuth();
    }, [dispatch]);

    if (isChecking) {
        return (
            <Loader
                message="Verifying your session..."
                fullScreen
            />
        );
    }

    return children;
}

export default AuthInitializer;
