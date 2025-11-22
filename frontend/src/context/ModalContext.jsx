import { createContext, useContext, useState, useCallback, useRef } from 'react';
import Modal from '../components/Modal';

const ModalContext = createContext(null);

export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: 'default', // 'default', 'alert', 'confirm'
    title: '',
    content: null,
    footer: null,
    size: 'md',
    onConfirm: null,
    onCancel: null,
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    confirmButtonColor: 'blue',
  });

  const resolveRef = useRef(null);

  const close = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    if (resolveRef.current) {
      resolveRef.current(false);
      resolveRef.current = null;
    }
  }, []);

  const showModal = useCallback(({ title, content, footer, size = 'md' }) => {
    setModalState({
      isOpen: true,
      type: 'default',
      title,
      content,
      footer,
      size,
      onConfirm: null,
      onCancel: null,
    });
  }, []);

  const alert = useCallback((message, title = 'Alert') => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModalState({
        isOpen: true,
        type: 'alert',
        title,
        content: <p className="text-slate-600">{message}</p>,
        size: 'sm',
        onConfirm: () => {
          resolve(true);
          resolveRef.current = null;
          setModalState((prev) => ({ ...prev, isOpen: false }));
        },
        confirmText: 'OK',
        confirmButtonColor: 'blue',
      });
    });
  }, []);

  const confirm = useCallback((message, title = 'Confirm', options = {}) => {
    const { 
      confirmText = 'Confirm', 
      cancelText = 'Cancel', 
      confirmButtonColor = 'blue' 
    } = options;

    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModalState({
        isOpen: true,
        type: 'confirm',
        title,
        content: <p className="text-slate-600">{message}</p>,
        size: 'sm',
        onConfirm: () => {
          resolve(true);
          resolveRef.current = null;
          setModalState((prev) => ({ ...prev, isOpen: false }));
        },
        onCancel: () => {
          resolve(false);
          resolveRef.current = null;
          setModalState((prev) => ({ ...prev, isOpen: false }));
        },
        confirmText,
        cancelText,
        confirmButtonColor,
      });
    });
  }, []);

  const getButtonColorClass = (color) => {
    const colors = {
      blue: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
      red: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
      emerald: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500',
      amber: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
    };
    return colors[color] || colors.blue;
  };

  return (
    <ModalContext.Provider value={{ showModal, close, alert, confirm }}>
      {children}
      
      <Modal
        isOpen={modalState.isOpen}
        onClose={modalState.type === 'default' ? close : modalState.onCancel || close}
        title={modalState.title}
        size={modalState.size}
        footer={
          modalState.type === 'default' ? modalState.footer : (
            <>
              {(modalState.type === 'confirm' || modalState.onCancel) && (
                <button
                  onClick={modalState.onCancel || close}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-all font-medium text-sm"
                >
                  {modalState.cancelText || 'Cancel'}
                </button>
              )}
              <button
                onClick={modalState.onConfirm || close}
                className={`px-6 py-2 text-white rounded-xl transition-all font-medium text-sm shadow-lg shadow-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 ${getButtonColorClass(modalState.confirmButtonColor)}`}
              >
                {modalState.confirmText || 'OK'}
              </button>
            </>
          )
        }
      >
        {modalState.content}
      </Modal>
    </ModalContext.Provider>
  );
};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};
