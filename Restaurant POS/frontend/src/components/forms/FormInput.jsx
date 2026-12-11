
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useState } from "react";

import "./FormInput.css";

function FormInput({
    label,
    name,
    type = "text",
    value,
    onChange,
    placeholder = "",
    required = false,
    disabled = false,
    error = "",
    helperText = "",
    autoComplete,
    min,
    max,
    maxLength,
    readOnly = false
}) {
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";
    const inputType =
        isPassword && showPassword ? "text" : type;

    return (
        <div className="form-input-group">
            {label && (
                <label htmlFor={name} className="form-input-label">
                    {label}
                    {required && <span className="required-mark"> *</span>}
                </label>
            )}

            <div
                className={`form-input-wrapper ${error ? "has-error" : ""
                    }`}
            >
                <input
                    id={name}
                    name={name}
                    type={inputType}
                    value={value ?? ""}
                    onChange={onChange}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    readOnly={readOnly}
                    autoComplete={autoComplete}
                    min={min}
                    max={max}
                    maxLength={maxLength}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error
                            ? `${name}-error`
                            : helperText
                                ? `${name}-helper`
                                : undefined
                    }
                />

                {isPassword && (
                    <button
                        type="button"
                        className="form-password-toggle"
                        onClick={() => setShowPassword((previous) => !previous)}
                        disabled={disabled}
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                    >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                )}
            </div>

            {error && (
                <span
                    className="form-input-error"
                    id={`${name}-error`}
                    role="alert"
                >
                    {error}
                </span>
            )}

            {!error && helperText && (
                <span
                    className="form-input-helper"
                    id={`${name}-helper`}
                >
                    {helperText}
                </span>
            )}
        </div>
    );
}

export default FormInput;
