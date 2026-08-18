import re

with open('apps/web/features/planning/calendar/components/calendar-view.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the components to extract
components = {
    'calendar-header.tsx': ['CalendarHeader', 'CalendarFilter'],
    'calendar-grid.tsx': ['MonthGrid'],
    'calendar-day-cell.tsx': ['DayCell'],
    'calendar-session-chip.tsx': ['SessionChip'],
    'calendar-day-detail.tsx': ['DayDetail', 'SessionRow'],
    'api-sync-hint.tsx': ['ApiSyncHint']
}

# Find the common imports at the top
top_imports = re.search(r'^(.*?)(?=const LOAD_TONE|export function CalendarView)', content, re.DOTALL).group(1)

# Extract functions
functions = {}
for match in re.finditer(r'^(export )?function (\w+)\(.*?^}', content, re.MULTILINE | re.DOTALL):
    func_name = match.group(2)
    func_body = match.group(0)
    functions[func_name] = func_body

# Generate the files
for filename, funcs in components.items():
    file_content = top_imports
    for func in funcs:
        # Add export if it's missing (for internal components that we are now exporting)
        body = functions[func]
        if not body.startswith('export '):
            body = 'export ' + body
        file_content += '\n' + body + '\n'
    
    with open(f'apps/web/features/planning/calendar/components/{filename}', 'w', encoding='utf-8') as f:
        f.write(file_content)

print('Files extracted!')
