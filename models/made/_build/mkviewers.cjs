// Writes models/made/<agent>/<ability>/viewer.html from viewer_template.html
const fs = require('fs'), path = require('path');
const ROOT = '/workspace/chats/dd4d82ac1fbe451c7ee6f7e3/models/made';
const tpl = fs.readFileSync(path.join(__dirname, 'viewer_template.html'), 'utf8');
const LIST = [
  { agent: 'reyna', ab: 'leer', title: 'Leer \u00b7 Reyna \u00b7 C', sub: 'models/made/reyna/leer/leer.glb' },
  { agent: 'reyna', ab: 'devour', title: 'Devour \u00b7 Reyna \u00b7 Q', sub: 'models/made/reyna/devour/devour.glb' },
  { agent: 'reyna', ab: 'dismiss', title: 'Dismiss \u00b7 Reyna \u00b7 E', sub: 'models/made/reyna/dismiss/dismiss.glb' },
  { agent: 'reyna', ab: 'empress', title: 'Empress \u00b7 Reyna \u00b7 X', sub: 'models/made/reyna/empress/empress.glb' },
  { agent: 'kayo', ab: 'frag-ment', title: 'FRAG/ment \u00b7 KAY/O \u00b7 C', sub: 'models/made/kayo/frag-ment/frag-ment.glb' },
  { agent: 'kayo', ab: 'null-cmd', title: 'NULL/cmd \u00b7 KAY/O \u00b7 X', sub: 'models/made/kayo/null-cmd/null-cmd.glb' },
];
for (const it of LIST) {
  const html = tpl.replace(/__TITLE__/g, it.title).replace(/__MODEL__/g, it.ab + '.glb').replace(/__SUB__/g, it.sub);
  fs.writeFileSync(path.join(ROOT, it.agent, it.ab, 'viewer.html'), html);
  console.log('viewer', it.agent, it.ab);
}
