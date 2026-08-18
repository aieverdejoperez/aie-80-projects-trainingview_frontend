import re

with open('apps/web/features/planning/calendar/components/calendar-view.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

top_imports = re.search(r'^(.*?)(?=const LOAD_TONE|export function CalendarView)', content, re.DOTALL).group(1)

# Add the new imports for the extracted components
new_imports = '''
import { CalendarHeader } from './calendar-header';
import { MonthGrid } from './calendar-grid';
import { ApiSyncHint } from './api-sync-hint';
'''

# The rest of the file is just LOAD_TONE and CalendarView.
# CalendarView goes from xport function CalendarView(props: CalendarViewProps) { 
# until the end of its block.
calendar_view_match = re.search(r'(const LOAD_TONE.*?)export function CalendarView.*?^}', content, re.MULTILINE | re.DOTALL)
if calendar_view_match:
    main_code = calendar_view_match.group(0)
    
    with open('apps/web/features/planning/calendar/components/calendar-view.tsx', 'w', encoding='utf-8') as f:
        f.write(top_imports + new_imports + main_code + '\n')
    print('calendar-view.tsx updated!')
else:
    print('Regex failed for calendar-view.tsx')
