const root = document.documentElement;
const themeButton = document.querySelector('.theme-button');
const themeLabel = themeButton.querySelector('.theme-label');

function updateThemeButton() {
  themeLabel.textContent = root.dataset.theme === 'light' ? 'Тёмная тема' : 'Светлая тема';
}

updateThemeButton();
themeButton.addEventListener('click', () => {
  const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = theme;
  updateThemeButton();
  try {
    localStorage.setItem('css-generators-theme', theme);
  } catch {
    // The theme still works when storage is disabled.
  }
});

function shadowColor(hex, opacity) {
  if (Number(opacity) === 1) return hex;
  const channels = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16));
  return `rgba(${channels.join(', ')}, ${opacity})`;
}

function triangleStyles(position, size, color) {
  const full = `${size}px`;
  const half = `${size / 2}px`;
  const directions = {
    'top-left': [`${full} ${full} 0 0`, 0],
    top: [`0 ${half} ${full} ${half}`, 2],
    'top-right': [`0 ${full} ${full} 0`, 1],
    left: [`${half} ${full} ${half} 0`, 1],
    right: [`${half} 0 ${half} ${full}`, 3],
    'bottom-left': [`${full} 0 0 ${full}`, 3],
    bottom: [`${full} ${half} 0 ${half}`, 0],
    'bottom-right': [`0 0 ${full} ${full}`, 2],
  };
  const [widths, filledSide] = directions[position];
  const colors = ['transparent', 'transparent', 'transparent', 'transparent'];
  colors[filledSide] = color;

  return [
    'width: 0;',
    'height: 0;',
    'border-style: solid;',
    `border-width: ${widths};`,
    `border-color: ${colors.join(' ')};`,
  ].join('\n');
}

const generators = {
  radius(fields) {
    const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
    const values = corners.map(corner => `${fields[corner].value}px`);
    return `border-radius: ${values.join(' ')};`;
  },
  text(fields) {
    const color = shadowColor(fields.color.value, fields.opacity.value);
    return `text-shadow: ${fields.x.value}px ${fields.y.value}px ${fields.blur.value}px ${color};`;
  },
  box(fields) {
    const inset = fields.inset.checked ? 'inset ' : '';
    const color = shadowColor(fields.color.value, fields.opacity.value);
    return `box-shadow: ${inset}${fields.x.value}px ${fields.y.value}px ${fields.blur.value}px ${fields.spread.value}px ${color};`;
  },
  triangle(fields, card) {
    const position = card.querySelector('input[name="position"]:checked').value;
    return triangleStyles(position, fields.size.value, fields.color.value);
  },
  gradient(fields) {
    const first = `${fields.start.value} ${fields.first.value}%`;
    const second = `${fields.end.value} ${fields.second.value}%`;
    return `background: ${fields.start.value};\nbackground: linear-gradient(${fields.angle.value}deg, ${first}, ${second});`;
  },
};

function updateField(input) {
  const output = input.closest('.field')?.querySelector('output');
  if (!output) return;

  if (input.type === 'color') {
    output.value = input.value.toUpperCase();
  } else if (input.dataset.unit === 'opacity') {
    output.value = `${Math.round(Number(input.value) * 100)}%`;
  } else {
    output.value = `${input.value}${input.dataset.unit}`;
  }
}

async function copyCss(result) {
  try {
    await navigator.clipboard.writeText(result.value);
    return true;
  } catch {
    result.focus();
    result.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

const copyStatus = document.querySelector('.copy-status');
document.querySelectorAll('[data-generator]').forEach(card => {
  const name = card.dataset.generator;
  const inputs = [...card.querySelectorAll('input')];
  const fields = Object.fromEntries(inputs.map(input => [input.name, input]));
  const sample = card.querySelector('.sample');
  const result = card.querySelector('textarea');
  const copyButton = card.querySelector('.copy-button');
  const copyLabel = copyButton.querySelector('.copy-label');
  let resetLabel;

  function render() {
    const css = generators[name](fields, card);
    sample.style.cssText = css;
    result.value = name === 'triangle' ? `.triangle {\n  ${css.replaceAll('\n', '\n  ')}\n}` : css;
  }

  inputs.forEach(updateField);
  render();
  card.addEventListener('input', event => {
    if (!inputs.includes(event.target)) return;
    updateField(event.target);
    render();
    clearTimeout(resetLabel);
    copyLabel.textContent = 'Копировать';
  });

  copyButton.addEventListener('click', async () => {
    const copied = await copyCss(result);
    if (copied && document.activeElement === result) copyButton.focus();
    clearTimeout(resetLabel);
    copyLabel.textContent = copied ? 'Скопировано' : 'Копировать';
    copyStatus.textContent = copied ? 'CSS скопирован' : 'CSS выделен для ручного копирования';
    resetLabel = setTimeout(() => {
      copyLabel.textContent = 'Копировать';
      copyStatus.textContent = '';
    }, 1800);
  });
});
