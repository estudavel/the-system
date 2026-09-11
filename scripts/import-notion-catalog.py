"""Build the study catalog from the user-provided Notion export, without study records."""
import collections
import csv
import io
import json
from pathlib import Path
import re
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
with zipfile.ZipFile(sys.argv[1]) as archive:
    complete = next(n for n in archive.namelist() if n.endswith('_all.csv'))
    rows = list(csv.DictReader(io.StringIO(archive.read(complete).decode('utf-8-sig'))))
    identities = {}
    for name in archive.namelist():
        if not name.endswith('.md'):
            continue
        body = archive.read(name).decode('utf-8-sig')
        title = body.splitlines()[0][2:]
        discipline = re.search(r'^Disciplina: (.*)$', body, re.M).group(1)
        parent = re.search(r'^item-pai: (.*)$', body, re.M)
        parent_id = re.findall(r'([a-f0-9]{32})\.md', parent.group(1))[0] if parent else ''
        key = (title, discipline, parent_id)
        assert key not in identities, key
        identities[key] = re.search(r'([a-f0-9]{32})\.md$', name).group(1)

for row in rows:
    parents = re.findall(r'([a-f0-9]{32})\.csv', row['item-pai'])
    assert len(parents) <= 1
    row['_parent'] = parents[0] if parents else ''
    row['_id'] = identities[(row['Assunto'], row['Disciplina'], row['_parent'])]
assert len(set(r['_id'] for r in rows)) == len(rows) == 532
names = {'📖 POR': 'Língua portuguesa', '🧮 MAT': 'Matemática', '🇬🇧 ING': 'Língua inglesa',
         '💰 MFI': 'Matemática financeira', '🏛️ CB': 'Conhecimentos bancários', '💻 INF': 'Informática',
         '🤝 V&N': 'Vendas e negociação', '📰 AMF': 'Atualidades do mercado financeiro'}

def number(value):
    n = float(value.replace('%', '').replace(',', '.')) if value else None
    assert n is None or 0 <= n <= 100
    return n

def order(row):
    match = re.match(r'\d+', row['Assunto'])
    return (list(names).index(row['Disciplina']), int(match.group()) if match else 999)

parents = sorted([r for r in rows if not r['_parent']], key=order)
courses, micros = [], []
for row in parents:
    courses.append(dict(id='notion-'+row['_id'], name=row['Assunto'], discipline=names[row['Disciplina']],
                        macrogroup='', weight=number(row['Peso']), macro=number(row['Representatividade (Macro)']),
                        incidence=number(row['Incidência (Micro)']), subjectId=None))
    child_ids = re.findall(r'([a-f0-9]{32})\.csv', row['subitem'])
    children = [r for r in rows if r['_parent'] == row['_id']]
    assert set(child_ids) == set(c['_id'] for c in children)
    for child in sorted(children, key=lambda c: child_ids.index(c['_id'])):
        assert child['Peso'] == row['Peso'] and child['Representatividade (Macro)'] == row['Representatividade (Macro)']
        micros.append(dict(id='notion-'+child['_id'], courseId='notion-'+row['_id'], title=child['Assunto'],
                           incidence=number(child['Incidência (Micro)']), done=False, completedAt=None, notes=''))
assert len(courses) == 94 and len(micros) == 438
data = dict(importId='notion-bb-31c3a740ffc58093982ac6ce293c9939-20260908',
            source='Exportação Notion fornecida pelo usuário', courses=courses, microtopics=micros)
(root/'lib/system/data').mkdir(exist_ok=True)
(root/'lib/system/data/notion-bb.json').write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
lines = ['# Importação do catálogo Notion', '', 'Fonte: ZIP anexado pelo usuário. CSV completo e páginas Markdown validam identidades e relações.', '',
         '| Disciplina | Temas | Microtemas |', '| --- | ---: | ---: |']
for discipline, count in collections.Counter(c['discipline'] for c in courses).items():
    ids = {c['id'] for c in courses if c['discipline'] == discipline}
    lines.append(f'| {discipline} | {count} | {sum(m["courseId"] in ids for m in micros)} |')
lines += ['', 'Total: **94 temas e 438 microtemas**, com os 532 registros e relações validados.', '',
          'Nomes, ordem dos subitens, pesos, representatividade e incidência foram preservados. Percentuais tornam-se pontos percentuais (25,64% → 25.64); vazios continuam nulos. Pesos e macros dos microtemas são iguais aos de seus temas em todos os registros e são herdados sem perda. Não há coluna separada de macrogrupo no arquivo; as oito disciplinas organizam o catálogo.', '',
          'A importação solicitada abrange conteúdo e prioridade acadêmica. Resultados, gold, teoria marcada e revisões antigas do Notion não são convertidos em novos estudos ou recompensas. O progresso existente no aplicativo é preservado; o ZIP original permanece a fonte do histórico Notion.', '',
          'A migração aplica o catálogo uma única vez por estado e conserva a marca nos backups. Temas com mesmo nome e disciplina são reaproveitados; microtemas são comparados dentro do tema. Edições e conclusões existentes não são sobrescritas. Excluir conteúdo após importar não faz ele reaparecer no próximo acesso.']
(root/'docs/notion-import.md').write_text('\n'.join(lines)+'\n')
print(f'{len(courses)} temas e {len(micros)} microtemas validados.')
