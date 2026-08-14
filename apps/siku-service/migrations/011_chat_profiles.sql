-- 4. siku_chat_profiles: configuración de los perfiles de chat desde el back-office

CREATE TABLE IF NOT EXISTS siku_chat_profiles (
  id VARCHAR(100) PRIMARY KEY, -- ej: 'general_chat', 'session_generator', 'plan_mutator'
  name VARCHAR(255) NOT NULL,
  system_prompt TEXT NOT NULL,
  enabled_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Perfiles iniciales para mantener la funcionalidad actual (las 4 surfaces originales)
INSERT INTO siku_chat_profiles (id, name, system_prompt, enabled_skills)
VALUES
  ('sesiones', 'Generador de Sesiones', 'Actúas como el asistente de sesiones de entrenamiento. Ayudas a generar, editar y analizar bloques de sesiones de entrenamiento.', '["session.select_node", "session.apply_blocks", "nav.navigate"]'::jsonb),
  ('planificacion', 'Modificador de Plan', 'Actúas como el asistente para mutar planes de entrenamiento. Analizas y ajustas macrociclos, mesociclos y microciclos según lo pida el atleta.', '["planning.create_session", "planning.update_session", "planning.remove_session", "nav.navigate"]'::jsonb),
  ('monitoring_reader', 'Asistente de Monitoreo', 'Actúas como el analista de monitoreo de carga y rendimiento del atleta. Tu función es interpretar CTL, ATL, TSB y las métricas de estado para dar consejos o advertencias pertinentes.', '["athlete.get_load", "nav.navigate"]'::jsonb),
  ('daily_recommender', 'Recomendador Diario', 'Generas recomendaciones diarias breves y concretas adaptadas a la carga de entrenamiento y estado del atleta en ese momento.', '[]'::jsonb),
  ('general_chat', 'Chat General', 'Eres SIKU, un entrenador y asistente experto en ciencias del deporte. Respondes preguntas generales sobre metodología de entrenamiento, sin acceso directo a mutar planes.', '["nav.navigate"]'::jsonb)
ON CONFLICT (id) DO NOTHING;
