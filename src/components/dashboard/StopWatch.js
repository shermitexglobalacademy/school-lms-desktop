import React, { useState, useRef } from 'react';
import '../dashboardCSS/StopWatch.css';

const StopWatch = () => {
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const [countdownMode, setCountdownMode] = useState(false);
  const [inputSeconds, setInputSeconds] = useState('');
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  const formatTime = (msTime) => {
    const ms = String(msTime % 1000).padStart(3, '0');
    const totalSeconds = Math.floor(msTime / 1000);
    const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}.${ms}`;
  };

  const start = () => {
    if (!running) {
      setRunning(true);
      startTimeRef.current = Date.now() - time;
      timerRef.current = setInterval(() => {
        const newTime = Date.now() - startTimeRef.current;
        if (countdownMode) {
          if (inputSeconds * 1000 - newTime <= 0) {
            setTime(0);
            clearInterval(timerRef.current);
            setRunning(false);
          } else {
            setTime(inputSeconds * 1000 - newTime);
          }
        } else {
          setTime(newTime);
        }
      }, 10);
    }
  };

  const stop = () => {
    setRunning(false);
    clearInterval(timerRef.current);
  };

  const reset = () => {
    setRunning(false);
    clearInterval(timerRef.current);
    setTime(0);
    setLaps([]);
  };

  const lap = () => {
    if (running && !countdownMode) {
      setLaps((prevLaps) => {
        const updatedLaps = [...prevLaps, time];
        console.log('Lap recorded:', formatTime(time)); // ✅ Debug log
        return updatedLaps;
      });
    } else {
      console.log('Lap not recorded: Not running or in countdown mode');
    }
  };

  const toggleMode = () => {
    reset();
    setCountdownMode(!countdownMode);
  };

  return (
    <div className="stopwatch-container">
      <h1 className="academy-heading">SHERMITEX GLOBAL ACADEMY</h1>
      <h2 className="subheading">Stopwatch | Timer</h2>

      <div className="timer-display">{formatTime(time)}</div>

      {countdownMode && !running && (
        <input
          type="number"
          className="countdown-input"
          placeholder="Enter seconds"
          value={inputSeconds}
          onChange={(e) => setInputSeconds(e.target.value)}
        />
      )}

      <div className="button-group">
        <button onClick={start}>Start</button>
        <button onClick={stop}>Stop</button>
        <button onClick={reset}>Reset</button>
        {!countdownMode && <button onClick={lap}>Lap</button>}
        <button onClick={toggleMode}>
          {countdownMode ? 'Switch to Stopwatch' : 'Switch to Countdown'}
        </button>
      </div>

      {!countdownMode && laps.length > 0 && (
        <div className="lap-list">
          <h3>Laps</h3>
          <ul>
            {laps.map((lapTime, idx) => (
              <li key={idx}>
                Lap {idx + 1}: {formatTime(lapTime)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default StopWatch;
