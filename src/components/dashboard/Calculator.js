import React, { useState, useEffect, useCallback } from 'react';
import { evaluate } from 'mathjs';
import '../dashboardCSS/Calculator.css';

const Calculator = () => {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);
  const [memory, setMemory] = useState(0);

  const calculate = useCallback(() => {
    try {
      const evalResult = evaluate(expression);
      setResult(evalResult.toString());
      setHistory((prev) => [
        ...prev,
        { expression, result: evalResult.toString() },
      ]);
      setExpression('');
    } catch {
      setResult('Error');
    }
  }, [expression]);

  useEffect(() => {
    const handleKeyPress = (event) => {
      const key = event.key;
      if ('0123456789/*-+.^()'.includes(key)) {
        setExpression((prev) => prev + key);
      } else if (key === 'Enter') {
        calculate();
      } else if (key === 'Backspace') {
        setExpression((prev) => prev.slice(0, -1));
      } else if (key === 'c' || key === 'C') {
        clear();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [calculate]);

  const handleClick = (value) => {
    setExpression((prev) => prev + value);
  };

  const clear = () => {
    setExpression('');
    setResult('');
  };

  const handleMemory = (action) => {
    if (action === 'M+') {
      setMemory(memory + parseFloat(result || '0'));
    } else if (action === 'M-') {
      setMemory(memory - parseFloat(result || '0'));
    } else if (action === 'MR') {
      setExpression(memory.toString());
    } else if (action === 'MC') {
      setMemory(0);
    }
  };

  return (
    <div className="calculator-outer">
      <h1 className="academy-heading">SHERMITEX GLOBAL ACADEMY</h1>
      <h2 className="subheading">Scientific Calculator</h2>

      <div className="calculator-inner">
        <div className="calculator-display">
          <input type="text" value={expression} readOnly placeholder="0" />
          <div className="calculator-result">{result}</div>
        </div>

        <div className="calculator-buttons">
          <button onClick={clear}>C</button>
          <button onClick={() => handleClick('(')}>(</button>
          <button onClick={() => handleClick(')')}>)</button>
          <button onClick={() => handleClick('/')}>÷</button>

          <button onClick={() => handleClick('7')}>7</button>
          <button onClick={() => handleClick('8')}>8</button>
          <button onClick={() => handleClick('9')}>9</button>
          <button onClick={() => handleClick('*')}>×</button>

          <button onClick={() => handleClick('4')}>4</button>
          <button onClick={() => handleClick('5')}>5</button>
          <button onClick={() => handleClick('6')}>6</button>
          <button onClick={() => handleClick('-')}>−</button>

          <button onClick={() => handleClick('1')}>1</button>
          <button onClick={() => handleClick('2')}>2</button>
          <button onClick={() => handleClick('3')}>3</button>
          <button onClick={() => handleClick('+')}>+</button>

          <button onClick={() => handleClick('0')}>0</button>
          <button onClick={() => handleClick('.')}>.</button>
          <button onClick={calculate}>=</button>
          <button onClick={() => handleClick('^')}>^</button>

          <button onClick={() => handleClick('sqrt(')}>√</button>
          <button onClick={() => handleClick('sin(')}>sin</button>
          <button onClick={() => handleClick('cos(')}>cos</button>
          <button onClick={() => handleClick('tan(')}>tan</button>

          <button onClick={() => handleClick('log(')}>log</button>
          <button onClick={() => handleClick('ln(')}>ln</button>
          <button onClick={() => handleClick('pi')}>π</button>
          <button onClick={() => handleClick('e')}>e</button>
        </div>

        <div className="memory-functions">
          <button onClick={() => handleMemory('M+')}>M+</button>
          <button onClick={() => handleMemory('M-')}>M-</button>
          <button onClick={() => handleMemory('MR')}>MR</button>
          <button onClick={() => handleMemory('MC')}>MC</button>
        </div>

        <div className="history">
          <h3>History</h3>
          <ul>
            {history.map((entry, index) => (
              <li key={index}>
                <strong>{entry.expression}</strong> = {entry.result}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Calculator;
