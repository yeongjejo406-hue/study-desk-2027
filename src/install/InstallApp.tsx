import { Download } from 'lucide-react';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

type InstallEvent = Event & { prompt: () => Promise<unknown> };
type InstallAction = { available: boolean; failed: boolean; install: () => Promise<void> };
const InstallContext = createContext<InstallAction | null>(null);

export function InstallProvider({ children }: { children: ReactNode }) {
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function offerInstall(event: Event) {
      if (window.matchMedia('(display-mode: standalone)').matches) return;
      const candidate = event as InstallEvent;
      if (typeof candidate.prompt !== 'function') return;
      event.preventDefault();
      setFailed(false);
      setOffer(candidate);
    }
    function installed() {
      setOffer(null);
      setFailed(false);
    }
    window.addEventListener('beforeinstallprompt', offerInstall);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', offerInstall);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  async function install() {
    if (!offer) return;
    // The browser only lets this event be used once, including after dismissal.
    setOffer(null);
    try { await offer.prompt(); }
    catch { setFailed(true); }
  }

  return <InstallContext value={{ available: !!offer, failed, install }}>{children}</InstallContext>;
}

export function InstallButton() {
  const action = use(InstallContext);
  if (!action) return null;
  if (action.failed) return <span className="muted" role="status">브라우저 메뉴에서 앱으로 설치해 주세요.</span>;
  if (!action.available) return null;
  return <button type="button" className="btn soft" onClick={() => void action.install()}>
    <Download size={17} aria-hidden="true" /> 앱 설치
  </button>;
}
