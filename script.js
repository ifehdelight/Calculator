const display = document.querySelector('.display');
const buttons = document.querySelector('.buttons');

let expression = '0';
let justCalculated = false;

const operators = new Set(['+', '-', '×', '÷']);

function updateDisplay() {
  display.textContent = expression;
  display.scrollLeft = display.scrollWidth;

  const length = expression.length;
  display.style.fontSize = length > 16 ? 'clamp(20px, 6vw, 26px)' :
                            length > 10 ? 'clamp(24px, 8vw, 30px)' :
                            'clamp(32px, 10vw, 40px)';
}

function getCurrentNumber() {
  return expression.split(/[+\-×÷]/).pop() || '';
}

function clearAll() {
  expression = '0';
  justCalculated = false;
}

function clearEntry() {
  const lastOperatorIndex = Math.max(
    expression.lastIndexOf('+'),
    expression.lastIndexOf('-'),
    expression.lastIndexOf('×'),
    expression.lastIndexOf('÷')
  );

  expression = lastOperatorIndex >= 0
    ? expression.slice(0, lastOperatorIndex + 1)
    : '0';
  justCalculated = false;
}

function backspace() {
  if (expression === 'Error' || justCalculated) {
    expression = '0';
  } else {
    expression = expression.slice(0, -1) || '0';
  }
  justCalculated = false;
}

function appendNumber(value) {
  if (expression === 'Error' || justCalculated) {
    expression = value;
    justCalculated = false;
    return;
  }

  if (value === '.') {
    if (getCurrentNumber().includes('.')) return;
    expression += getCurrentNumber() === '' ? '0.' : '.';
    return;
  }

  if (expression === '0') {
    expression = value;
  } else {
    expression += value;
  }
}

function appendOperator(operator) {
  if (expression === 'Error') expression = '0';

  const lastCharacter = expression.slice(-1);
  if (operators.has(lastCharacter)) {
    expression = expression.slice(0, -1) + operator;
  } else {
    expression += operator;
  }
  justCalculated = false;
}

function applyPercent() {
  if (expression === 'Error') return;

  if (operators.has(expression.slice(-1))) return;

  const parts = expression.split(/[+\-×÷]/);
  if (parts.length !== 1) {
    const start = expression.search(/[+\-×÷][^+\-×÷]*$/);
    if (start >= 0) {
      const operator = expression[start];
      const prefix = expression.slice(0, start);
      const number = Number(expression.slice(start + 1));
      if (Number.isFinite(number)) {
        expression = prefix + operator + String(number / 100);
      }
    }
  } else {
    const number = Number(expression);
    if (Number.isFinite(number)) expression = String(number / 100);
  }
  justCalculated = false;
}

function calculate() {
  if (!expression || expression === 'Error' || operators.has(expression.slice(-1))) return;

  const tokens = expression.match(/(?:\d+(?:\.\d*)?|[+\-×÷])/g);
  if (!tokens || tokens.join('') !== expression.replace(/%/g, '').replace(/ /g, '')) {
    expression = 'Error';
    justCalculated = true;
    updateDisplay();
    return;
  }

  const values = [];
  const operations = [];

  tokens.forEach((token) => {
    if (operators.has(token)) {
      operations.push(token);
    } else {
      values.push(Number(token));
    }
  });

  if (values.length !== operations.length + 1) {
    expression = 'Error';
    justCalculated = true;
    updateDisplay();
    return;
  }

  for (let index = 0; index < operations.length;) {
    if (operations[index] === '×' || operations[index] === '÷') {
      const left = values[index];
      const right = values[index + 1];
      const result = operations[index] === '×' ? left * right : left / right;

      if (!Number.isFinite(result)) {
        expression = 'Error';
        justCalculated = true;
        updateDisplay();
        return;
      }

      values.splice(index, 2, result);
      operations.splice(index, 1);
    } else {
      index += 1;
    }
  }

  let result = values[0];
  operations.forEach((operation, index) => {
    result = operation === '+' ? result + values[index + 1] : result - values[index + 1];
  });

  if (!Number.isFinite(result)) {
    expression = 'Error';
  } else {
    const rounded = Number.parseFloat(result.toPrecision(12));
    expression = String(Object.is(rounded, -0) ? 0 : rounded);
  }

  justCalculated = true;
}

function handleInput(value, action) {
  if (action === 'clear-all') clearAll();
  else if (action === 'clear-entry') clearEntry();
  else if (action === 'backspace') backspace();
  else if (action === 'calculate') calculate();
  else if (operators.has(value)) appendOperator(value);
  else if (value === '%') applyPercent();
  else appendNumber(value);

  updateDisplay();
}

buttons.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  handleInput(button.dataset.value, button.dataset.action);
});

window.addEventListener('keydown', (event) => {
  const keyMap = { Enter: '=', '=': '=', '*': '×', '/': '÷', x: '×', X: '×' };
  let value;

  if (/^[0-9.]$/.test(event.key)) value = event.key;
  else if (['+', '-'].includes(event.key)) value = event.key;
  else if (keyMap[event.key]) value = keyMap[event.key];
  else if (event.key === '%') value = '%';

  if (value) {
    event.preventDefault();
    handleInput(value, value === '=' ? 'calculate' : undefined);
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    handleInput(undefined, 'backspace');
  } else if (event.key === 'Escape') {
    event.preventDefault();
    handleInput(undefined, 'clear-all');
  } else if (event.key === 'Delete') {
    event.preventDefault();
    handleInput(undefined, 'clear-entry');
  }
});

updateDisplay();
