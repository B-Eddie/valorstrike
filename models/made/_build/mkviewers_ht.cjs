// Writes models/made/<agent>/<ability>/viewer.html for the Harbor + Tejo models from viewer_template.html
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const tpl = fs.readFileSync(path.join(__dirname, 'viewer_template.html'), 'utf8');
const LIST = [
  { agent: 'harbor', ab: 'cascade', title: 'Cascade \u00b7 Harbor \u00b7 C' },
  { agent: 'harbor', ab: 'cove', title: 'Cove \u00b7 Harbor \u00b7 Q' },
  { agent: 'harbor', ab: 'high-tide', title: 'High Tide \u00b7 Harbor \u00b7 E' },
  { agent: 'harbor', ab: 'reckoning', title: 'Reckoning \u00b7 Harbor \u00b7 X' },
  { agent: 'tejo', ab: 'special-delivery', title: 'Special Delivery \u00b7 Tejo \u00b7 Q' },
  { agent: 'tejo', ab: 'guided-salvo', title: 'Guided Salvo \u00b7 Tejo \u00b7 E' },
  { agent: 'tejo', ab: 'armageddon', title: 'Armageddon \u00b7 Tejo \u00b7 X' },
];
for (const it of LIST) {
  const html = tpl.replace(/__TITLE__/g, it.title).replace(/__MODEL__/g, it.ab + '.glb').replace(/__SUB__/g, 'models/made/' + it.agent + '/' + it.ab + '/' + it.ab + '.glb');
  fs.writeFileSync(path.join(ROOT, it.agent, it.ab, 'viewer.html'), html);
  console.log('viewer', it.agent, it.ab);
}
