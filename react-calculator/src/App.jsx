import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const OPERATORS = ["+", "-", "\u00d7", "\u00f7"];

function formatDisplay(value) {
  if (value === "Error") return value;
  if (value.length > 12) {
    const num = Number(value);
    if (!Number.isFinite(num)) return "Error";
    return num.toExponential(5).replace("e+", "e");
  }
  return value;
}

function compute(a, b, operator) {
  const x = Number(a);
  const y = Number(b);
  switch (operator) {
    case "+":
      return x + y;
    case "-":
      return x - y;
    case "\u00d7":
      return x * y;
    case "\u00f7":
      return y === 0 ? NaN : x / y;
    default:
      return y;
  }
}

const initialState = {
  display: "0",
  prev: null,
  operator: null,
  waitingForOperand: false,
  lastExpression: "",
};

export default function App() {
  const [state, setState] = useState(initialState);
  const { display, prev, operator, waitingForOperand, lastExpression } = state;

  const inputDigit = useCallback((digit) => {
    setState((s) => {
      if (s.display === "Error") {
        return { ...initialState, display: digit };
      }
      if (s.waitingForOperand) {
        return { ...s, display: digit, waitingForOperand: false };
      }
      if (s.display === "0") {
        return { ...s, display: digit };
      }
      if (s.display.replace("-", "").replace(".", "").length >= 12) {
        return s;
      }
      return { ...s, display: s.display + digit };
    });
  }, []);

  const inputDecimal = useCallback(() => {
    setState((s) => {
      if (s.display === "Error") return { ...initialState, display: "0." };
      if (s.waitingForOperand) return { ...s, display: "0.", waitingForOperand: false };
      if (s.display.includes(".")) return s;
      return { ...s, display: s.display + "." };
    });
  }, []);

  const clearAll = useCallback(() => setState(initialState), []);

  const toggleSign = useCallback(() => {
    setState((s) => {
      if (s.display === "0" || s.display === "Error") return s;
      return {
        ...s,
        display: s.display.startsWith("-") ? s.display.slice(1) : "-" + s.display,
      };
    });
  }, []);

  const inputPercent = useCallback(() => {
    setState((s) => {
      if (s.display === "Error") return s;
      const num = Number(s.display) / 100;
      return { ...s, display: String(num) };
    });
  }, []);

  const performOperation = useCallback((nextOperator) => {
    setState((s) => {
      if (s.display === "Error") return s;
      const inputValue = Number(s.display);

      if (s.prev === null) {
        return {
          ...s,
          prev: inputValue,
          operator: nextOperator,
          waitingForOperand: true,
          lastExpression: `${s.display} ${nextOperator}`,
        };
      }

      if (s.waitingForOperand) {
        return { ...s, operator: nextOperator, lastExpression: `${s.prev} ${nextOperator}` };
      }

      const result = compute(s.prev, inputValue, s.operator);
      if (!Number.isFinite(result)) {
        return { ...initialState, display: "Error" };
      }
      const resultStr = String(Math.round(result * 1e10) / 1e10);
      return {
        ...s,
        display: resultStr,
        prev: result,
        operator: nextOperator,
        waitingForOperand: true,
        lastExpression: `${resultStr} ${nextOperator}`,
      };
    });
  }, []);

  const equals = useCallback(() => {
    setState((s) => {
      if (s.display === "Error" || s.operator === null || s.prev === null) return s;
      const inputValue = Number(s.display);
      const result = compute(s.prev, inputValue, s.operator);
      if (!Number.isFinite(result)) {
        return { ...initialState, display: "Error" };
      }
      const resultStr = String(Math.round(result * 1e10) / 1e10);
      return {
        display: resultStr,
        prev: null,
        operator: null,
        waitingForOperand: true,
        lastExpression: `${s.prev} ${s.operator} ${inputValue} =`,
      };
    });
  }, []);

  const backspace = useCallback(() => {
    setState((s) => {
      if (s.display === "Error" || s.waitingForOperand) return { ...s, display: "0" };
      if (s.display.length <= 1 || (s.display.length === 2 && s.display.startsWith("-"))) {
        return { ...s, display: "0" };
      }
      return { ...s, display: s.display.slice(0, -1) };
    });
  }, []);

  useEffect(() => {
    function handleKey(e) {
      if (e.key >= "0" && e.key <= "9") inputDigit(e.key);
      else if (e.key === ".") inputDecimal();
      else if (e.key === "+") performOperation("+");
      else if (e.key === "-") performOperation("-");
      else if (e.key === "*") performOperation("\u00d7");
      else if (e.key === "/") {
        e.preventDefault();
        performOperation("\u00f7");
      } else if (e.key === "Enter" || e.key === "=") equals();
      else if (e.key === "Backspace") backspace();
      else if (e.key === "Escape") clearAll();
      else if (e.key === "%") inputPercent();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [inputDigit, inputDecimal, performOperation, equals, backspace, clearAll, inputPercent]);

  const shownValue = useMemo(() => formatDisplay(display), [display]);

  return (
    <div className="calc-body">
      <div className="calc-brand">
        <span className="calc-brand-mark" />
        MODEL&nbsp;C-01
      </div>

      <div className="calc-screen">
        <div className="calc-expression">{lastExpression || "\u00a0"}</div>
        <div className="calc-display">{shownValue}</div>
      </div>

      <div className="calc-grid">
        <button className="key key-fn" onClick={clearAll}>AC</button>
        <button className="key key-fn" onClick={toggleSign}>+/&minus;</button>
        <button className="key key-fn" onClick={inputPercent}>%</button>
        <button className={`key key-op ${operator === "\u00f7" ? "key-op-active" : ""}`} onClick={() => performOperation("\u00f7")}>&divide;</button>

        <button className="key key-num" onClick={() => inputDigit("7")}>7</button>
        <button className="key key-num" onClick={() => inputDigit("8")}>8</button>
        <button className="key key-num" onClick={() => inputDigit("9")}>9</button>
        <button className={`key key-op ${operator === "\u00d7" ? "key-op-active" : ""}`} onClick={() => performOperation("\u00d7")}>&times;</button>

        <button className="key key-num" onClick={() => inputDigit("4")}>4</button>
        <button className="key key-num" onClick={() => inputDigit("5")}>5</button>
        <button className="key key-num" onClick={() => inputDigit("6")}>6</button>
        <button className={`key key-op ${operator === "-" ? "key-op-active" : ""}`} onClick={() => performOperation("-")}>&minus;</button>

        <button className="key key-num" onClick={() => inputDigit("1")}>1</button>
        <button className="key key-num" onClick={() => inputDigit("2")}>2</button>
        <button className="key key-num" onClick={() => inputDigit("3")}>3</button>
        <button className={`key key-op ${operator === "+" ? "key-op-active" : ""}`} onClick={() => performOperation("+")}>+</button>

        <button className="key key-num key-zero" onClick={() => inputDigit("0")}>0</button>
        <button className="key key-num" onClick={inputDecimal}>.</button>
        <button className="key key-equals" onClick={equals}>=</button>
      </div>
    </div>
  );
}
