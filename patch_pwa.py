import re

with open('apps/web/features/notifications/PwaSetup.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("navigator.serviceWorker.register('/sw.js').then(", """const isOffline = localStorage.getItem('tv_offline_mode') === 'true';
        navigator.serviceWorker.register(`/sw.js?offline=${isOffline}`).then(""")

with open('apps/web/features/notifications/PwaSetup.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Patched PwaSetup.tsx')
