'use client';

// useSubject — el sujeto de la pantalla, leído de la URL, con IDENTIDAD ESTABLE.
//
// `readSubject` es puro y devuelve un objeto NUEVO en cada llamada. Eso da igual
// mientras el resultado se usa y se tira, pero aquí el sujeto acaba dentro de las
// query keys de react-query y de las deps de varios `useMemo` de los containers:
// un objeto nuevo por render dispararía recálculos en cadena en cada tecla que
// toque el estado local de la pantalla.
//
// Se memoiza por VALOR (`kind` + `id`), no por la referencia de `searchParams` —
// que Next también renueva— para que navegar cambiando otro parámetro cualquiera
// (el `date` del calendario, sin ir más lejos) no cuente como cambio de sujeto.

import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import { SELF, type Subject, readSubject, subjectId } from './subject';

export function useSubject(): Subject {
  const searchParams = useSearchParams();
  const read = readSubject(searchParams);
  const kind = read.kind;
  const id = subjectId(read);

  return useMemo<Subject>(() => {
    if (kind === 'athlete' && id) return { kind: 'athlete', id };
    if (kind === 'group' && id) return { kind: 'group', id };
    return SELF;
  }, [kind, id]);
}
