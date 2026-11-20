import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { ComponentProps, ReactNode } from 'react';

export interface ArgusPortalProps {
  container?: ComponentProps<typeof BaseDialog.Portal>['container'];
  children?: ReactNode;
}

export const Portal = ({ container, children }: ArgusPortalProps) => (
  <BaseDialog.Portal container={container}>{children}</BaseDialog.Portal>
);
