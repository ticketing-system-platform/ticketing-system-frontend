import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export default function AuthField({ label, name, type = 'text', error, ...input }) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const errorId = name + '-error'

  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={password && visible ? 'text' : type}
          className={password ? 'input pr-12' : 'input'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          autoComplete={password ? 'new-password' : name}
          {...input}
        />
        {password && (
          <button
            type="button"
            aria-label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()}
            aria-controls={name}
            onClick={() => setVisible((current) => !current)}
            className="btn btn-icon absolute inset-y-0 right-1 my-auto text-muted hover:text-accent"
          >
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-negative">{error[0]}</p>
      )}
    </div>
  )
}
