import type { ButtonHTMLAttributes } from 'react'
import { playSound } from '../audio/player.ts'

interface KeyProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'red' | 'yellow' | 'black' | 'white'
}

// A big lacquered button.
export const Key = ({ tone = 'yellow', className = '', onClick, ...rest }: KeyProps) => (
  <button
    type="button"
    className={`key ${tone} ${className}`}
    onClick={(event) => {
      playSound('click')
      onClick?.(event)
    }}
    {...rest}
  />
)
