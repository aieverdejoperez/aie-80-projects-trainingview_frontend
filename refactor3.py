import os

def prepend(filename, text):
    path = f'apps/web/features/planning/calendar/components/{filename}'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text + '\n' + content)

prepend('calendar-grid.tsx', "import { DayCell } from './calendar-day-cell';")
prepend('calendar-day-cell.tsx', "import { SessionChip } from './calendar-session-chip';")
prepend('calendar-view.tsx', "import { DayDetail } from './calendar-day-detail';")

