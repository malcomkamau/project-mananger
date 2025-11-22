import Toast from './Toast';

export default function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-100 flex flex-col gap-2 w-full max-w-sm pointer-events-none">
      <div className="flex flex-col items-center gap-2 pointer-events-auto px-4 w-full">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onClose={removeToast}
          />
        ))}
      </div>
    </div>
  );
}
