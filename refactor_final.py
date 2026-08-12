import re

with open('apps/web/features/planning/calendar/components/calendar-view.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# The order of functions in the file:
# 1. CalendarView
# 2. CalendarFilter
# 3. CalendarHeader
# 4. MonthGrid
# 5. DayCell
# 6. SessionChip
# 7. DayDetail
# 8. SessionRow
# 9. ApiSyncHint

functions = [
    'CalendarView',
    'CalendarFilter',
    'CalendarHeader',
    'MonthGrid',
    'DayCell',
    'SessionChip',
    'DayDetail',
    'SessionRow',
    'ApiSyncHint'
]

# Find the start index of each function
indices = {}
for func in functions:
    match = re.search(r'^(export )?function ' + func + r'\(', content, re.MULTILINE)
    indices[func] = match.start()

# Sort them to get the ranges
sorted_funcs = sorted(indices.keys(), key=lambda x: indices[x])

extracted = {}
for i, func in enumerate(sorted_funcs):
    start = indices[func]
    if i + 1 < len(sorted_funcs):
        end = indices[sorted_funcs[i+1]]
        extracted[func] = content[start:end].strip()
    else:
        extracted[func] = content[start:].strip()

# Now create the files
top_imports = re.search(r'^(.*?)(?=const LOAD_TONE|export function CalendarView)', content, re.DOTALL).group(1)

files = {
    'calendar-header.tsx': ['CalendarFilter', 'CalendarHeader'],
    'calendar-grid.tsx': ['MonthGrid'],
    'calendar-day-cell.tsx': ['DayCell'],
    'calendar-session-chip.tsx': ['SessionChip'],
    'calendar-day-detail.tsx': ['DayDetail', 'SessionRow'],
    'api-sync-hint.tsx': ['ApiSyncHint']
}

for filename, funcs in files.items():
    file_content = top_imports
    if filename == 'calendar-grid.tsx':
        file_content += "\nimport { DayCell } from './calendar-day-cell';\n"
    if filename == 'calendar-day-cell.tsx':
        file_content += "\nimport { SessionChip } from './calendar-session-chip';\n"
    for func in funcs:
        body = extracted[func]
        if not body.startswith('export '):
            body = 'export ' + body
        file_content += '\n' + body + '\n'
    
    with open(f'apps/web/features/planning/calendar/components/{filename}', 'w', encoding='utf-8') as f:
        f.write(file_content)

# Update calendar-view.tsx
new_imports = '''
import { CalendarHeader } from './calendar-header';
import { MonthGrid } from './calendar-grid';
import { DayDetail } from './calendar-day-detail';
import { ApiSyncHint } from './api-sync-hint';
'''
calendar_view_body = extracted['CalendarView']
calendar_view_prefix = re.search(r'(const LOAD_TONE.*?)export function CalendarView', content, re.MULTILINE | re.DOTALL).group(1)

with open('apps/web/features/planning/calendar/components/calendar-view.tsx', 'w', encoding='utf-8') as f:
    f.write(top_imports + new_imports + calendar_view_prefix + calendar_view_body + '\n')

print('Extraction complete!')
