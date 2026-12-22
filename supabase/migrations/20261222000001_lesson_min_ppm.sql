-- Velocidad mínima para superar ejercicios de lección (diseño 2026-12-22-lecciones-afianzar).
-- null = la del 5 de la evaluación en que se hizo cada práctica (por defecto); 0 = sin mínimo; otro número = esas PPM.
alter table public.group_settings
  add column lesson_min_ppm int check (lesson_min_ppm between 0 and 400);
