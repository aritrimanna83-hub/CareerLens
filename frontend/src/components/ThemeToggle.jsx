
import { useTheme } from "../context/ThemeContext";
import { Lightbulb } from "lucide-react";
import "./ThemeToggle.css";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      className={`theme-toggle ${theme === "dark" ? "bulb-on" : "bulb-off"}`}
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title="Change theme"
    >
      <span className="bulb-glow"></span>
      <Lightbulb
        size={21}
        strokeWidth={1.8}
        className="bulb-icon"
      />
    </button>
  );
}

export default ThemeToggle;
