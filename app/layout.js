import './globals.css'
import PinGate from '@/components/PinGate'
import ScreensaverWrapper from '@/components/ScreensaverWrapper'

export const metadata = {
  title: 'Family Hub',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <PinGate>
          <ScreensaverWrapper>
            {children}
          </ScreensaverWrapper>
        </PinGate>
      </body>
    </html>
  )
}