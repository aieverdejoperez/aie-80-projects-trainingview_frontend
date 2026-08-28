import re

with open('apps/web/components/nav/avatar-menu.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('const [pushSupported, setPushSupported] = useState(false);', '''const [pushSupported, setPushSupported] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);''')

content = content.replace('''  useEffect(() => {
    setIsStandalone(detectIsStandalone());
    setPushSupported('serviceWorker' in navigator && 'PushManager' in window);
  }, []);''', '''  useEffect(() => {
    setIsStandalone(detectIsStandalone());
    setPushSupported('serviceWorker' in navigator && 'PushManager' in window);
    setOfflineMode(localStorage.getItem('tv_offline_mode') === 'true');
  }, []);''')

content = content.replace('''        {isStandalone && pushSupported && (''', '''        <MenuRow
          icon="wifi"
          label={
            <div className="flex w-full items-center justify-between">
              <span>Modo offline (Caché PWA)</span>
              <div
                className={cn(
                  'h-5 w-8 rounded-full border-2 transition-colors relative',
                  offlineMode ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)]' : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)]'
                )}
              >
                <div className={cn('absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all', offlineMode ? 'left-4' : 'left-0.5 bg-[color:var(--color-border)]')}></div>
              </div>
            </div>
          }
          onClick={() => {
            const newValue = !offlineMode;
            setOfflineMode(newValue);
            if (newValue) {
              localStorage.setItem('tv_offline_mode', 'true');
            } else {
              localStorage.removeItem('tv_offline_mode');
            }
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.register(`/sw.js?offline=${newValue}`).then(() => {
                window.location.reload();
              });
            } else {
              window.location.reload();
            }
          }}
        />
        {isStandalone && pushSupported && (''')

with open('apps/web/components/nav/avatar-menu.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Patched avatar-menu.tsx')
