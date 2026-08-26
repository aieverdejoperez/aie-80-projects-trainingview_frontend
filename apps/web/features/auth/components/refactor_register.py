import re

with open('register-view.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Buscamos el import de differenceInYears para la lógica, o simplemente lo hacemos con zod en el schema, y en la view usamos watch('birth_date')
# En register-view.tsx, formApi es un prop: ormApi: UseFormReturn<RegisterFormValues>
# Podemos hacer:
# const birthDate = formApi.watch('birth_date');
# const age = birthDate && !isNaN(Date.parse(birthDate)) ? differenceInYears(new Date(), new Date(birthDate)) : null;
# const showGuardian = age !== null && age < 18 && age >= 14;

replacement_imports = """import { useId, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { differenceInYears } from 'date-fns';"""

content = content.replace("import { useId, useState } from 'react';\nimport type { UseFormReturn } from 'react-hook-form';", replacement_imports)

# Inject showGuardian calculation
replacement_vars = """  const {
    register,
    formState: { errors },
  } = formApi;

  const birthDate = formApi.watch('birth_date');
  const age = birthDate && !isNaN(Date.parse(birthDate)) ? differenceInYears(new Date(), new Date(birthDate)) : null;
  const showGuardian = age !== null && age < 18 && age >= 14;
"""
content = content.replace("  const {\n    register,\n    formState: { errors },\n  } = formApi;\n", replacement_vars)

# Inject inputs after EMAIL
input_block = """
            {/* BIRTH DATE */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="reg-birth-date" className={labelUppercaseClassName}>
                Fecha de Nacimiento
              </Label>
              <Input
                id="reg-birth-date"
                type="date"
                invalid={Boolean(errors.birth_date)}
                className={cn(inputClassName, errors.birth_date && inputErrorClassName)}
                {...register('birth_date')}
              />
              {errors.birth_date && (
                <span role="alert" className={inlineErrorClassName}>
                  Fecha inválida o menor de 14 años
                </span>
              )}
            </div>

            {/* GUARDIAN EMAIL */}
            {showGuardian && (
              <div className="flex flex-col gap-[var(--space-input-stack)]">
                <Label htmlFor="reg-guardian-email" className={labelUppercaseClassName}>
                  Email del Tutor Legal (Requerido para menores de 18)
                </Label>
                <Input
                  id="reg-guardian-email"
                  type="email"
                  placeholder="tutor@ejemplo.com"
                  invalid={Boolean(errors.guardian_email)}
                  className={cn(inputClassName, errors.guardian_email && inputErrorClassName)}
                  {...register('guardian_email')}
                />
                {errors.guardian_email && (
                  <span role="alert" className={inlineErrorClassName}>
                    Debes indicar el email de tu tutor legal
                  </span>
                )}
              </div>
            )}
"""

content = content.replace("{/* CONTRASEÑA con toggle ojo */}", input_block + "\n            {/* CONTRASEÑA con toggle ojo */}")

with open('register-view.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")
