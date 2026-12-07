-- Paramètres de bassin — demande de Charles du 2026-12-07 (données seulement, aucune table ni droit modifié).
-- À appliquer APRÈS la fusion du code (sa-terrain / sa-admin / portail savent afficher l'écumoire à choix et la pastille jaune).
--   1) Écumoire : l'ancien niveau d'eau numérique « mi-écumoire » devient 3 choix : Bas / Adéquat / Débordement (Adéquat = conforme).
--      Nouvelle clé « ecu » : les anciens relevés (pouces, fractions) gardent leurs valeurs sous l'ancienne clé.
--   2) Température (enregistrée en °C) : minimum spa 90 °F = 32,22 °C ; minimum piscine 80 °F = 26,66 °C (sous le minimum = hors norme).
--      Pas de maximum demandé : la zone va jusqu'au haut de l'échelle.
--   3) Alcalinité : 80–150 ppm conforme (vert), hors de cette plage = à surveiller (jaune).
-- Types touchés : SP (spa) ; GEN, MI, ME, RE (piscines). JE (jeux d'eau), PA (pataugeoire) et LIV : température et écumoire inchangées.
begin;

update types_bassin t set fields = x.fields, updated_at = now()
from (
  select tb.code, jsonb_agg(
    case
      when f->>'label' ilike '%écumoire%' then jsonb_build_object(
        'key', 'ecu', 'label', 'Écumoire', 'unit', '', 'kind', 'choix', 'choix', jsonb_build_array('Bas', 'Adéquat', 'Débordement'),
        'icon', 'waves', 'min', 1, 'max', 3, 'lo', 2, 'hi', 2, 'step', 1,
        'actions', jsonb_build_array('Niveau d’eau ajusté', 'Eau retirée', 'Signaler seulement'))
      when f->>'key' = 'alc' then f || jsonb_build_object('min', 40, 'max', 200, 'lo', 80, 'hi', 150, 'hors', 'watch')
      when f->>'key' = 'temp' and tb.code = 'SP' then f || jsonb_build_object('min', 25, 'max', 41, 'lo', 32.22, 'hi', 41)
      when f->>'key' = 'temp' and tb.code in ('GEN', 'MI', 'ME', 'RE') then f || jsonb_build_object('min', 20, 'max', 34, 'lo', 26.66, 'hi', 34)
      else f
    end order by o) as fields
  from types_bassin tb, jsonb_array_elements(tb.fields::jsonb) with ordinality as e(f, o)
  where tb.code in ('SP', 'GEN', 'MI', 'ME', 'RE')
  group by tb.code
) x
where t.code = x.code;

commit;
