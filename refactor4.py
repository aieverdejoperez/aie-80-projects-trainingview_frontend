import os

def update_imports(filename):
    path = f'apps/web/features/planning/calendar/components/{filename}'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace import { CalendarHeader, DayDetail } from './calendar-view';
    # or similar imports
    
    content = content.replace("import { CalendarHeader, DayDetail } from './calendar-view';", 
                              "import { CalendarHeader } from './calendar-header';\nimport { DayDetail } from './calendar-day-detail';")
    content = content.replace("import { CalendarHeader } from './calendar-view';",
                              "import { CalendarHeader } from './calendar-header';")
    content = content.replace("import { DayDetail } from './calendar-view';",
                              "import { DayDetail } from './calendar-day-detail';")
                              
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

update_imports('calendar-month-view.tsx')
update_imports('calendar-week-view.tsx')

