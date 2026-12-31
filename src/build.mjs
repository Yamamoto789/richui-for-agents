// Build the default distribution without optional profiles.
import {readFileSync,writeFileSync} from 'node:fs';
import {compile} from './compile.mjs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const entries=compile(new URL('../skills/rich-ui/scripts/',import.meta.url));
const rows=entries.map(([name,c])=>[name,c.required.join(', '),c.optional.join(', ')||'—',c.extension?'opt-in':'core']);
writeFileSync(new URL('../docs/components.md',import.meta.url),
  '# Components · 元件清單\n\nGenerated from `src/components.mjs` · 由元件定義自動生成\n\n'+
  '| Type · 類型 | Required · 必填 | Optional · 選填 | Mode · 模式 |\n|---|---|---|---|\n'+
  rows.map(row=>'| '+row.join(' | ')+' |').join('\n')+
  '\n\nEquity and formats require extended mode. · equity 與 formats 需要啟用擴充模式。\n');

// Keep the portable Skill in sync with the MCP and API instructions.
const {presentationRule}=await import('../skills/rich-ui/scripts/spec.mjs');
const rules=['auto','rich','minimal','explicit'].map(mode=>
  '- **'+mode[0].toUpperCase()+mode.slice(1)+'** '+presentationRule(mode));
const skill=read('../skills/rich-ui/SKILL.md');
const markers=/<!-- presentation:start -->[^]*?<!-- presentation:end -->/g;
if(skill.match(markers)?.length!==1)throw Error('Expected one Skill presentation section');
writeFileSync(new URL('../skills/rich-ui/SKILL.md',import.meta.url),skill.replace(markers,
  ['<!-- presentation:start -->',...rules,'<!-- presentation:end -->'].join('\n')));
