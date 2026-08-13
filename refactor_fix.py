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

top_imports = re.search(r'^(.*?)(?=const LOAD_TONE|export function CalendarView)', content, re.DOTALL).group(1)

# Brace matching extractor
functions = {}
for match in re.finditer(r'^(export )?function (\w+)\(', content, re.MULTILINE):
    func_name = match.group(2)
    start_index = match.start()
    
    # find the first '{'
    open_brace_idx = content.find('{', start_index)
    if open_brace_idx == -1:
        continue
        
    brace_count = 1
    i = open_brace_idx + 1
    while i < len(content) and brace_count > 0:
        if content[i] == '{':
            brace_count += 1
        elif content[i] == '}':
            brace_count -= 1
        i += 1
        
    end_index = i
    func_body = content[start_index:end_index]
    functions[func_name] = func_body

for filename, funcs in components.items():
    file_content = top_imports
    if filename == 'calendar-grid.tsx':
        file_content += "\nimport { DayCell } from './calendar-day-cell';\n"
    if filename == 'calendar-day-cell.tsx':
        file_content += "\nimport { SessionChip } from './calendar-session-chip';\n"
    for func in funcs:
        body = functions[func]
        if not body.startswith('export '):
            body = 'export ' + body
        file_content += '\n' + body + '\n'
    
    with open(f'apps/web/features/planning/calendar/components/{filename}', 'w', encoding='utf-8') as f:
        f.write(file_content)

print('Files extracted correctly!')
