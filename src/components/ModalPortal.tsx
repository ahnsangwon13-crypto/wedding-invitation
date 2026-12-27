import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: React.ReactNode;
}

let activeModalCount = 0;
let savedBodyOverflow = '';

function syncVisualViewportHeight() {
  const vv = window.visualViewport;
  if (!vv) return;
  document.documentElement.style.setProperty(
    '--modal-vvh',
    `${Math.round(vv.height)}px`
  );
  document.documentElement.classList.add('has-modal-vvh');
}

export const ModalPortal: React.FC<ModalPortalProps> = ({ children }) => {
  useEffect(() => {
    if (activeModalCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      syncVisualViewportHeight();
    }
    activeModalCount += 1;

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncVisualViewportHeight);
      vv.addEventListener('scroll', syncVisualViewportHeight);
    }

    return () => {
      if (vv) {
        vv.removeEventListener('resize', syncVisualViewportHeight);
        vv.removeEventListener('scroll', syncVisualViewportHeight);
      }

      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
        document.documentElement.classList.remove('has-modal-vvh');
        document.documentElement.style.removeProperty('--modal-vvh');
      }
    };
  }, []);

  const target = document.getElementById('modal-root') || document.body;
  return createPortal(children, target);
};
