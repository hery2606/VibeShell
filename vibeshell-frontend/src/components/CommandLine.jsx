import React from 'react';

/**
 * CommandLine component representing the prompt input area of the terminal shell.
 */
export default function CommandLine({
  value,
  onChange,
  onSubmit,
  onKeyDown,
  disabled,
  inputRef
}) {
  return (
    <form onSubmit={onSubmit} className="border-t border-neutral-800 bg-[#0c0c0c] p-2.5 flex gap-2 items-center">
      <span className="text-lime-400 pl-2 select-none font-mono font-bold">{'>'}</span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder=""
        className="flex-1 bg-transparent border-none outline-none text-lime-400 text-sm font-mono caret-lime-400"
        disabled={disabled}
        autoFocus
        aria-label="Terminal input"
      />
      <button type="submit" className="hidden">Send</button>
    </form>
  );
}
