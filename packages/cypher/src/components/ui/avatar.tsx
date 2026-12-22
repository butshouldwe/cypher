import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { avatar, type AvatarVariants } from './avatar.variants';

export interface AvatarProps
  extends ComponentPropsWithoutRef<typeof BaseAvatar.Root>, AvatarVariants {
  src?: string;
  alt?: string;
  /** Fallback initials shown while loading or when the image fails. */
  fallback?: string;
}

/**
 * Identity mark with image → initials fallback (flat API over Base UI).
 * @summary Shows a profile image with an initials fallback.
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(
  ({ src, alt, fallback, size, className, ...props }, ref) => {
    const slots = avatar({ size });
    return (
      <BaseAvatar.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        {src && <BaseAvatar.Image src={src} alt={alt} className={slots.image()} />}
        <BaseAvatar.Fallback className={slots.fallback()}>{fallback ?? '?'}</BaseAvatar.Fallback>
      </BaseAvatar.Root>
    );
  },
);

Avatar.displayName = 'Avatar';
