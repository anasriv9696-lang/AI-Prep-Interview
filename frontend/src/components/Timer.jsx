import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

function Timer({ timeLeft, totalTime }) {
    const safeTotal = totalTime > 0 ? totalTime : 60;
    const percentage = Math.max(0, Math.min(100, (timeLeft / safeTotal) * 100));

    let pathColor = "#6848df";
    if (timeLeft <= 10) {
        pathColor = "#ef4444";
    } else if (timeLeft <= 20) {
        pathColor = "#f59e0b";
    }

    return (
        <div className="timer-ring">
            <CircularProgressbar
                value={percentage}
                text={`${timeLeft}s`}
                styles={buildStyles({
                    textSize: "22px",
                    pathColor,
                    textColor: timeLeft <= 10 ? "#ef4444" : "#25243c",
                    trailColor: "#ece8ff",
                })}
            />
        </div>
    );
}

export default Timer;
