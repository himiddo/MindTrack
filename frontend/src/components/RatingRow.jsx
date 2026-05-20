import React from 'react';

export default function RatingRow({ value, onChange, labelId, getAriaLabel, style }) {
  return (
    <div
      className="rating-row"
      role="group"
      aria-labelledby={labelId}
      style={style}
    >
      {[1,2,3,4,5,6,7,8,9,10].map(n => (
        <button
          key={n}
          type="button"
          className={`rating-btn${value === n ? ' selected' : ''}`}
          aria-pressed={value === n}
          aria-label={getAriaLabel ? getAriaLabel(n) : String(n)}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
