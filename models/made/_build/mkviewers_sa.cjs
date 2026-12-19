// Writes models/made/<agent>/<ability>/viewer.html for the Skye + Astra models from viewer_template.html
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const tpl = fs.readFileSync(path.join(__dirname, 'viewer_template.html'), 'utf8');
const LIST = [
  { agent: 'skye', ab: 'guiding_light', title: 'Guiding Light · Skye · E' },
  { agent: 'skye', ab: 'seekers', title: 'Seekers · Skye · X' },
  { agent: 'astra', ab: 'gravity_well', title: 'Gravity Well · Astra · C' },
  { agent: 'astra', ab: 'nova_pulse', title: 'Nova Pulse · Astra · Q' },
  { agent: 'astra', ab: 'nebula', title: 'Nebula · Astra · E' },
  { agent: 'astra', ab: 'cosmic_divide', title: 'Cosmic Divide · Astra · X' },
];
for (const it of LIST) {
  const html = tpl.replace(/__TITLE__/g, it.title).replace(/__MODEL__/g, it.ab + '.glb').replace(/__SUB__/g, 'models/made/' + it.agent + '/' + it.ab + '/' + it.ab + '.glb');
  fs.mkdirSync(path.join(ROOT, it.agent, it.ab), { recursive: true });
  fs.writeFileSync(path.join(ROOT, it.agent, it.ab, 'viewer.html'), html);
  console.log('viewer', it.agent, it.ab);
}
