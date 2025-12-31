type ToastProps = {
  message: string
  onDismiss: () => void
}

export function Toast({ message, onDismiss }: ToastProps) {
  return (
    <div className="toast">
      <span>{message}</span>
      <button className="toast-close" onClick={onDismiss}>×</button>
    </div>
  )
}
