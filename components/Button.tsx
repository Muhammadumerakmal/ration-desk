type ButtonProps = {
  type?: "submit" | "button";
  variant?: "primary" | "secondary";
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
};

export default function Button({
  type = "submit",
  variant = "primary",
  disabled = false,
  className,
  onClick,
  children,
}: ButtonProps) {
  const classes = ["btn", `btn--${variant}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
