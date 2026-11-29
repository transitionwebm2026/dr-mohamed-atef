'use client';

import type { ReactNode } from 'react';
import { useContact } from '@/lib/cms/hooks';

/**
 * Phone / WhatsApp / e-mail links that follow the CMS (site_globals) and fall back to
 * src/config/site.ts. Server components pass the icon markup as children.
 */

interface PhoneLinkProps {
  /** Accessible prefix, e.g. "Call us" → "Call us: 010 …". */
  label: string;
  className?: string;
  numberClassName?: string;
  /** Render the number after the children (default true). */
  showNumber?: boolean;
  /** Use the secondary phone instead (renders nothing when it is not set). */
  secondary?: boolean;
  children?: ReactNode;
}

export function PhoneLink({ label, className, numberClassName = 'whitespace-nowrap', showNumber = true, secondary = false, children }: PhoneLinkProps) {
  const contact = useContact();
  const phone = secondary ? contact.secondaryPhone : { display: contact.phoneDisplay, href: contact.phoneHref };
  if (!phone) return null;

  return (
    <a href={phone.href} aria-label={`${label}: ${phone.display}`} className={className}>
      {children}
      {showNumber ? (
        <span dir="ltr" className={numberClassName}>
          {phone.display}
        </span>
      ) : null}
    </a>
  );
}

interface WhatsAppLinkProps {
  message?: string;
  /** The message is the default greeting → the CMS default message replaces it when set. */
  greeting?: boolean;
  className?: string;
  ariaLabel?: string;
  children?: ReactNode;
}

export function WhatsAppLink({ message, greeting = false, className, ariaLabel, children }: WhatsAppLinkProps) {
  const contact = useContact();
  const text = greeting && message !== undefined ? contact.greeting(message) : message;
  return (
    <a href={contact.whatsappUrl(text)} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} className={className}>
      {children}
    </a>
  );
}

export function EmailLink({ className, children }: { className?: string; children?: ReactNode }) {
  const { email } = useContact();
  if (!email) return null;
  return (
    <a href={`mailto:${email}`} className={className}>
      {children}
      <span dir="ltr">{email}</span>
    </a>
  );
}
