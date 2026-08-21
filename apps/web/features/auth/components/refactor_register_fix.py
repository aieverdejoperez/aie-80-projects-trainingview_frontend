import re

with open('register-view.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

target = \"\"\"  const {
    register,
    watch,
    formState: { errors },
  } = formApi;\"\"\"

replacement = \"\"\"  const {
    register,
    watch,
    formState: { errors },
  } = formApi;

  const birthDate = watch('birth_date');
  const age = birthDate && !isNaN(Date.parse(birthDate)) ? differenceInYears(new Date(), new Date(birthDate)) : null;
  const showGuardian = age !== null && age < 18 && age >= 14;\"\"\"

content = content.replace(target, replacement)

with open('register-view.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")
