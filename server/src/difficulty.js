// Bot difficulty for online rooms (offline DIFF table in index.html): easy is practice only, normal / hard count for
// progression and ranked. Server bots use the shared BotBrain levels (reaction k / aim level) plus damage and move speed.
export const DIFF_NAMES=Object.freeze(['easy','normal','hard']);
export const DIFFS=Object.freeze({
 easy:Object.freeze({react:1.55,aim:1.7,dmg:0.6,speed:0.8}),
 normal:Object.freeze({react:1,aim:1,dmg:1,speed:1}),
 hard:Object.freeze({react:0.62,aim:0.62,dmg:1.3,speed:1.15})
});
export const normDiff=d=>DIFF_NAMES.includes(d)?d:'normal';
export const diffOf=d=>DIFFS[normDiff(d)];
export const countsForProgression=d=>normDiff(d)!=='easy';
