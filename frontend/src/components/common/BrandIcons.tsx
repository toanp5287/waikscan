interface IconProps {
  className?: string;
}

export function WalkScanLogoIcon({ className = 'w-12 h-12' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-label="WalkScan icon">
      <path d="M15 7H10.5C8.567 7 7 8.567 7 10.5V15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M33 7H37.5C39.433 7 41 8.567 41 10.5V15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M15 41H10.5C8.567 41 7 39.433 7 37.5V33" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M33 41H37.5C39.433 41 41 39.433 41 37.5V33" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="26.5" cy="14.5" r="2.75" fill="currentColor" />
      <path d="M19 23.5L22.5 20.5L26.5 22L29.5 25L33 24" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.5 21.5L22 28.5L17 34" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22.5 27.5L27.5 30.5L29 36" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GoogleGIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

export function GoogleDriveIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M8.25 3.5L1.5 15.2L4.88 21L11.63 9.3L8.25 3.5Z" fill="#00AC47" />
      <path d="M15.75 3.5H8.25L15 15.2H22.5L15.75 3.5Z" fill="#FFBA00" />
      <path d="M4.88 21H19.12L22.5 15.2H8.25L4.88 21Z" fill="#2684FC" />
    </svg>
  );
}

export function CameraScanSvgIcon({ className = 'w-12 h-12' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M13 8H9.5C7.567 8 6 9.567 6 11.5V15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M35 8H38.5C40.433 8 42 9.567 42 11.5V15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13 40H9.5C7.567 40 6 38.433 6 36.5V33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M35 40H38.5C40.433 40 42 38.433 42 36.5V33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 19.5C14 18.119 15.119 17 16.5 17H19.2L20.6 14.8C20.97 14.22 21.61 13.87 22.3 13.87H25.7C26.39 13.87 27.03 14.22 27.4 14.8L28.8 17H31.5C32.881 17 34 18.119 34 19.5V30.5C34 31.881 32.881 33 31.5 33H16.5C15.119 33 14 31.881 14 30.5V19.5Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="24" cy="24.5" r="4.25" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}
