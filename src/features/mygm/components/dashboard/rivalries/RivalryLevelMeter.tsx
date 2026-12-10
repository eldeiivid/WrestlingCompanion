import "./RivalryLevelMeter.scss";

interface RivalryLevelMeterProps {
  level: number;
  large?: boolean;
}

// Rivalry level: four skewed slabs (STYLE-GUIDE §7). The maximum level turns white.
export default function RivalryLevelMeter({
  level,
  large = false,
}: RivalryLevelMeterProps) {
  return (
    <span
      className={[
        "rivalry-meter",
        large ? "rivalry-meter--large" : "",
        level === 4 ? "is-max" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="meter"
      aria-label="Rivalry level"
      aria-valuemin={1}
      aria-valuemax={4}
      aria-valuenow={level}
      aria-valuetext={
        level === 4 ? "Level 4 of 4, maximum level" : `Level ${level} of 4`
      }
    >
      {[1, 2, 3, 4].map((step) => (
        <span key={step} className={step <= level ? "is-on" : undefined} />
      ))}
    </span>
  );
}
