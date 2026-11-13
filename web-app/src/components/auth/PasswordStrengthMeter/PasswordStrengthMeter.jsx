import { getPasswordStrength } from "../../../utils/validators";
import "./PasswordStrengthMeter.css";

const STRENGTH_LABELS = ["Rất yếu", "Yếu", "Trung bình", "Khá", "Mạnh"];
const BAR_COUNT = 4;

export default function PasswordStrengthMeter({ password }) {
  if (!password) return null;

  const strength = getPasswordStrength(password);

  return (
    <div className={`strength-meter strength-meter--${strength}`}>
      <div className="strength-meter__bars">
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span key={index} className={index < strength ? "is-active" : ""} />
        ))}
      </div>
      <small>{STRENGTH_LABELS[strength]}</small>
    </div>
  );
}
