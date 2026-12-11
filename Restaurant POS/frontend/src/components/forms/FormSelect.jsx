
import "./FormSelect.css";

function FormSelect({
    label,
    name,
    value,
    onChange,
    options = [],
    placeholder = "Select an option",
    required = false,
    disabled = false,
    error = "",
    helperText = ""
}) {
    return (
        <div className="form-select-group">
            {label && (
                <label htmlFor={name} className="form-select-label">
                    {label}
                    {required && <span className="required-mark"> *</span>}
                </label>
            )}

            <select
                id={name}
                name={name}
                value={value ?? ""}
                onChange={onChange}
                required={required}
                disabled={disabled}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error
                        ? `${name}-error`
                        : helperText
                            ? `${name}-helper`
                            : undefined
                }
                className={error ? "form-select-error-border" : ""}
            >
                <option value="" disabled>
                    {placeholder}
                </option>

                {options.map((option) => {
                    const optionValue =
                        typeof option === "string"
                            ? option
                            : option.value;

                    const optionLabel =
                        typeof option === "string"
                            ? option
                            : option.label;

                    return (
                        <option
                            key={optionValue}
                            value={optionValue}
                            disabled={
                                typeof option === "string"
                                    ? false
                                    : Boolean(option.disabled)
                            }
                        >
                            {optionLabel}
                        </option>
                    );
                })}
            </select>

            {error && (
                <span
                    className="form-select-error"
                    id={`${name}-error`}
                    role="alert"
                >
                    {error}
                </span>
            )}

            {!error && helperText && (
                <span
                    className="form-select-helper"
                    id={`${name}-helper`}
                >
                    {helperText}
                </span>
            )}
        </div>
    );
}

export default FormSelect;
