const fs = require('node:fs');
const file = 'apps/web/components/nav/top-nav.tsx';
let text = fs.readFileSync(file, 'utf8');

text = text.replace('const updateMutation = useUpdateSeasonMutation();', 
\const updateMutation = useUpdateSeasonMutation();
  const { data: seasonList } = useSeasonListQuery();
  const fullSeason = seasonList?.seasons.find((s) => s.id === season.id);\);

text = text.replace('updateMutation.mutate({ id: season.id, body: { ...season, name: newName.trim() } });',
\if (fullSeason) {
        updateMutation.mutate({ id: season.id, body: { ...fullSeason, name: newName.trim() } });
      } else {
        window.alert('No se puede renombrar ahora, cargando datos...');
      }\);

fs.writeFileSync(file, text);
