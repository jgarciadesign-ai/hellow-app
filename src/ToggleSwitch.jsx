import React from 'react';

export default function ToggleSwitch({ label, checked, onChange, disabled, name, required }) {
  return <label className="hellow-switch-label">
    <span>{label}</span>
    <span className="hellow-switch">
      <input type="checkbox" role="switch" name={name} required={required} checked={checked}
        disabled={disabled} onChange={onChange && (event => onChange(event.target.checked))} />
      <span aria-hidden="true" />
    </span>
  </label>;
}
