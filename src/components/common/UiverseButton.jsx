// From Uiverse.io by Wendell47 - https://uiverse.io/Wendell47/gentle-cheetah-21
// MIT License, Copyright (c) Wendell47 (Wendel Araujo dos Santos)
import './UiverseButton.css';

function UiverseButton({
  children,
  className = '',
  type = 'button',
  ...buttonProps
}) {
  return (
    <button
      {...buttonProps}
      type={type}
      className={`uiverse-button ${className}`.trim()}
    >
      <span className="uiverse-button__label">{children}</span>
      <span className="uiverse-button__hover-effect" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

export default UiverseButton;
