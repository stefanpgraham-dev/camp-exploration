/* Camp & Exploration — Foundry VTT v14 / D&D 5e */
const ID = "camp-exploration";
const SOCKET = `module.${ID}`;
const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

const SKILLS = {
  acr:"Acrobatics", ani:"Animal Handling", arc:"Arcana", ath:"Athletics",
  dec:"Deception", his:"History", ins:"Insight", itm:"Intimidation",
  inv:"Investigation", med:"Medicine", nat:"Nature", prc:"Perception",
  per:"Persuasion", prf:"Performance", rel:"Religion", slt:"Sleight of Hand",
  ste:"Stealth", sur:"Survival"
};
const OTHER = {
  str: "Strength check", navigator: "Navigator's tools (manual)", map: "Map (manual)",
  tools: "Appropriate tools (manual)", instrument: "Musical instrument (manual)",
  tinkering: "Tinker's tools (manual)", herbalism: "Herbalism kit (manual)",
  cooking: "Cook's utensils (manual)", downtime: "Choose skill or N/A when rolling", na:"N/A — no check"
};
const CATALOG = {
  exploration: [
    {id:"guide", name:"Guide", required:"nat", checks:["nat","his","inv","map"], pair:["his","inv","map"], note:"Nature plus History or Investigation; map as a manual alternative"},
    {id:"scout", name:"Scout", required:"prc", checks:["prc","sur","ste"], pair:["sur","ste"], note:"Perception & Survival or Stealth"},
    {id:"navigator", name:"Navigator", required:"navigator", checks:["navigator","sur"], pair:["sur"], note:"Navigator's tools & Survival"},
    {id:"tracker", name:"Tracker", required:"prc", checks:["prc","nat","sur"], pair:["nat","sur"], note:"Perception & Nature or Survival"},
    {id:"quartermaster", name:"Quartermaster", required:"ath", checks:["ath"], note:"Athletics"},
    {id:"cartographer", name:"Cartographer", required:"tools", checks:["tools","his","sur"], pair:["his","sur"], note:"Tools & History or Survival"},
    {id:"packmaster", name:"Packmaster", required:"ani", checks:["ani"], note:"Animal Handling"},
    {id:"entertainer", name:"Entertainer", requiredAny:["prf","instrument"], checks:["prf","instrument"], note:"Performance OR musical instrument (one skill, not a pair)"},
    {id:"rearguard", name:"Rear Guard", required:"dec", checks:["dec","sur"], pair:["sur"], note:"Deception & Survival"},
    {id:"traveller", name:"Traveller", checks:["sur"], note:"Survival check. Open to everyone, including untrained travellers."}
  ],
  camp: [
    {id:"setcamp", name:"Set Camp", requiredAny:["ath","str"], checks:["ath","str"], note:"Athletics OR Strength (one check)"},
    {id:"keepwatch", name:"Keep Watch", required:"prc", checks:["prc"], note:"Perception"},
    {id:"fortify", name:"Fortify Camp", requiredAny:["sur","tinkering"], checks:["sur","tinkering"], note:"Survival OR Tinkering (one skill, not a pair)"},
    {id:"perimeter", name:"Scout Perimeter", required:"prc", checks:["prc","sur","ste"], pair:["sur","ste"], note:"Perception & Survival or Stealth"},
    {id:"hunter", name:"Hunter or Trapper", required:"sur", checks:["sur","ste","nat"], pair:["ste","nat"], note:"Survival & Stealth or Nature"},
    {id:"forage", name:"Forage", required:"herbalism", checks:["herbalism","nat","sur"], pair:["nat","sur"], note:"Herbalism & Nature or Survival"},
    {id:"leader", name:"Leader", requiredAny:["per","dec"], checks:["per","dec","prf","itm"], pair:["prf","itm"], note:"(Persuasion or Deception) AND (Performance or Intimidation)"},
    {id:"entertainer", name:"Entertainer", requiredAny:["prf","instrument"], checks:["prf","instrument"], note:"Performance OR musical instrument (one check)"},
    {id:"cook", name:"Cook", required:"cooking", checks:["cooking"], note:"Cook's utensils"},
    {id:"downtime", name:"Other Downtime", checks:["downtime"], note:"Varies; choose your own check"},
    {id:"fullrest", name:"Full Rest", checks:[], note:"No roll"}
  ],
  finder: [
    {id:"scout", name:"Campsite Scout", required:"prc", checks:["prc","sur","ste"], pair:["sur","ste"], note:"Perception plus Survival or Stealth"},
    {id:"guide", name:"Campsite Guide", required:"nat", checks:["nat","his","inv","map"], pair:["his","inv","map"], note:"Nature plus History or Investigation; map as a manual alternative"}
  ]
};
const DC_LABELS = [
  {value:0,label:"0 — Inn / established settlement"},
  {value:5,label:"5 — Peaceful countryside"},
  {value:10,label:"10 — Tamed wilderness / city streets"},
  {value:15,label:"15 — Untamed, hazardous or unknown terrain"},
  {value:20,label:"20 — Deadly wilderness / monster-infested caves"},
  {value:25,label:"25 — Utterly inhospitable / untravelled"},
  {value:30,label:"30 — Alien planes / unspeakable horror"}
];
const WATCHES = [
  {id:"",name:"No watch"},
  {id:"first",name:"First watch · hours 1–2"},
  {id:"second",name:"Second watch · hours 3–4"},
  {id:"third",name:"Third watch · hours 5–6"},
  {id:"fourth",name:"Fourth watch · hours 7–8"}
];
const PACES = [
  {id:"fast",name:"Fast",rate:"+25%",effect:"Offsets proficiency advantage: Perception, Survival, Stealth"},
  {id:"normal",name:"Normal",rate:"Standard",effect:"Offsets proficiency advantage: Stealth"},
  {id:"slow",name:"Slow",rate:"−25%",effect:"Grants advantage: Perception, Survival"}
];
const LIGHTING = [
  {id:"bright",name:"Bright Light",effect:"Clear visibility"},
  {id:"dim",name:"Dim Light",effect:"Limited visibility"},
  {id:"dark",name:"Darkness",effect:"No ordinary sight"}
];
const LIGHT_SOURCES = [
  {id:"none",name:"None",effect:"No party illumination"},
  {id:"dim",name:"Dim Light",effect:"Limited local illumination"},
  {id:"bright",name:"Bright Light",effect:"Clear local illumination"}
];
// Descriptive, non-automated suggestions: roles retain one check and no rewards/penalties.
const ROLE_GUIDANCE = {
  exploration:{
    guide:"Choose an efficient route; identify safe landmarks and potential obstacles. Nature + History/Investigation (or Map).",
    scout:"Look ahead for threats, tracks and concealed routes before the party arrives.",
    navigator:"Keep bearings, compare terrain with the map and avoid drifting off course.",
    tracker:"Identify creatures or travellers who passed through and estimate their direction.",
    quartermaster:"Keep luggage accessible, balance loads and secure delicate equipment.",
    cartographer:"Record landmarks, routes and hazards to make future journeys easier.",
    packmaster:"Keep mounts and pack animals calm, watered and moving together.",
    entertainer:"Lift spirits and maintain morale during a difficult march.",
    rearguard:"Watch the party’s trail and discourage or detect anyone following.",
    traveller:"Keep up with the march and assist the group with routine travel."
  },
  finder:{
    scout:"Examine the perimeter for danger, tracks, visibility and concealed approaches.",
    guide:"Check shelter, terrain stability, access and whether the site suits the party."
  },
  camp:{
    setcamp:"Pitch shelters, organise bedding and help keep the camp dry and orderly.",
    keepwatch:"Remain alert while the camp is active; note unusual sights and sounds.",
    fortify:"Improve cover, reinforce entrances or place simple non-mechanical obstacles.",
    perimeter:"Inspect nearby ground, approaches and traces of potential visitors.",
    hunter:"Seek game or set simple traps; the GM decides what resources are available.",
    forage:"Look for safe plants, herbs or water; the GM adjudicates any useful finds.",
    leader:"Coordinate duties, settle disputes and keep the camp functioning. Requires a social check from each group: Persuasion/Deception and Performance/Intimidation for paired advantage.",
    entertainer:"Tell stories, play music or improve the evening’s atmosphere.",
    cook:"Prepare and distribute meals using what the party already has.",
    downtime:"Describe the activity, select any applicable skill, or mark N/A without rolling.",
    fullrest:"Undertake no camp duty; the GM controls actual Short/Long Rest mechanics."
  }
};
const guidance=(stage)=>CATALOG[stage].map(r=>({...r,guidance:ROLE_GUIDANCE[stage]?.[r.id]||""}));
const SUPPLY_SIZES = [12,10,8,6,4,0];
const DEFAULT_STATE = {
  rollId:"initial", dc:15, chaos:3, pace:"normal", visibilityEnabled:true, lighting:"bright", lightSource:"none", supply:{die:8, checked:false}, npcSlots:[], excluded:[], assignments:{},
  history:{}, site:{scout:null,guide:null,outcome:null}
};
let app;
let writeQueue = Promise.resolve();

function safeState() {
  const raw = game.settings.get(ID, "state") || {};
  const state = foundry.utils.mergeObject(foundry.utils.deepClone(DEFAULT_STATE), raw, {inplace:false});
  if (raw.day !== undefined && !raw.rollId) {
    const prefix = raw.day + ":";
    state.history = Object.fromEntries(Object.entries(state.history)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, result]) => [key.slice(prefix.length), result]));
    state.supply.checked = raw.supply?.lastDay === raw.day;
    for (const duty of ["scout", "guide"]) {
      const result = state.site[duty];
      if (result?.day !== raw.day) state.site[duty] = null;
      else delete result.day;
    }
  }
  delete state.day;
  delete state.supply.lastDay;
  return state;
}
function actorFor(userId, state) {
  if (!userId.startsWith("npc-")) {
    const user=game.users.get(userId);
    const assigned=user?.character;
    if (assigned?.system && typeof assigned==="object") return assigned;
    // Resolve an assigned ID if the User document has not resolved it yet.
    const actorId=typeof assigned==="string" ? assigned : user?._source?.character;
    return typeof actorId==="string" ? game.actors?.get(actorId) ?? null : null;
  }
  const slot = (state ?? safeState()).npcSlots.find(entry => entry.id === userId);
  return slot ? game.actors.get(slot.actorId) ?? null : null;
}
// Derived proficiency includes Jack of All Trades and effects that modify
// skill proficiency without changing .value. Fall back for older actor data.
function skillRank(actor, skill) {
  if (!SKILLS[skill]) return 0;
  const data=actor?.system?.skills?.[skill];
  if (!data) return 0;
  const derived=data.prof?.multiplier;
  if (derived != null && derived !== "" && Number.isFinite(Number(derived)))
    return Math.max(0,Number(derived));
  const stored=Number(data.value ?? 0);
  const rank=Number.isFinite(stored) ? Math.max(0,stored) : 0;
  return rank<0.5 && actor.flags?.dnd5e?.jackOfAllTrades ? 0.5 : rank;
}
function role(stage, key) { return CATALOG[stage]?.find(r => r.id === key); }
function assignment(state, uid) {
  return state.assignments[uid] || {exploration:["",""],camp:["",""],finder:"",watch:""};
}
// House rule: an applicable pace penalty cancels the ADVANTAGE from
// ordinary proficiency, not proficiency itself, and never adds disadvantage
// on its own. Expertise protects one tier, leaving advantage. Slow pace
// grants advantage even when untrained. This applies to this board only.
function paceEffect(skill, pace="normal") {
  if (pace === "slow" && ["prc","sur"].includes(skill)) return "advantage";
  if (pace === "fast" && ["prc","sur","ste"].includes(skill)) return "disadvantage";
  if (pace === "normal" && skill === "ste") return "disadvantage";
  return "";
}
function effectiveQualification(actor, skill, pace="normal") {
  if (!actor || !SKILLS[skill]) return false;
  const rank=skillRank(actor,skill);
  return rank >= 0.5 || paceEffect(skill,pace) === "advantage";
}
// Abstract local visibility: any positive sense range is sufficient for the board.
// This does not change token vision or the actor's actual sense range.
function senseRange(actor, sense) {
  const senses=actor?.system?.attributes?.senses;
  const value=senses?.ranges?.[sense] ?? senses?.[sense];
  return Number(value?.value ?? value ?? 0) || 0;
}
function effectiveLight(actor, visibility) {
  if (!visibility?.visibilityEnabled) return "bright";
  const ambient=visibility.lighting;
  const source=visibility.lightSource;
  const light=ambient==="bright" || source==="bright" ? "bright"
    : ambient==="dim" || source==="dim" ? "dim" : "dark";
  if (light==="bright" || senseRange(actor,"truesight")>0 || senseRange(actor,"blindsight")>0) return "bright";
  if (senseRange(actor,"darkvision")>0) return light==="dim" ? "bright" : "dim";
  return light;
}
function visibilityPenalty(actor, skill, visibility, finder=false) {
  if (!visibility?.visibilityEnabled) return "";
  const light=effectiveLight(actor,visibility);
  const conspicuous=(visibility.lighting==="dark" && ["dim","bright"].includes(visibility.lightSource))
    || (visibility.lighting==="dim" && visibility.lightSource==="bright");
  if (skill==="ste" && conspicuous) return "Conspicuous party light";
  if (light!=="bright" && (finder || ["prc","inv","nat"].includes(skill) || (skill==="sur" && light==="dark")))
    return light==="dark" ? "Effective darkness" : "Effective dim light";
  return "";
}
function proficiencyAdvantageTier(actor, skill, pace="normal", visibility=null, finder=false) {
  // 0 = normal, 1 = advantage, 2 = protected advantage from Expertise.
  // Dice always use normal advantage (never roll three dice), and the
  // actor's proficiency / Expertise modifiers remain on the character sheet.
  const rank=skillRank(actor,skill);
  let tier=rank >= 2 ? 2 : rank >= 1 ? 1 : 0;
  const effect=paceEffect(skill,pace);
  if (effect === "advantage") tier=Math.max(1,tier);
  if (effect === "disadvantage") tier=Math.max(0,tier-1);
  if (visibilityPenalty(actor,skill,visibility,finder)) tier=Math.max(0,tier-1);
  return tier;
}
function roleSkillGroups(roleDef) {
  return {
    first: roleDef?.requiredAny || (roleDef?.required ? [roleDef.required] : []),
    second: roleDef?.pair || []
  };
}
function skillCounts(actor,skill,pace="normal",confirmedTool=false,visibility=null,finder=false) {
  if (!actor) return false;
  if (SKILLS[skill]) return proficiencyAdvantageTier(actor,skill,pace,visibility,finder)>0;
  if (visibilityPenalty(actor,skill,visibility,finder)) return false;
  // Tool/map proficiencies are not consistently accessible across D&D 5e
  // versions. Let players confirm them explicitly in the check dialog.
  return !!confirmedTool && ["navigator","tools","herbalism","map"].includes(skill);
}
// Eligibility is independent of paired advantage and visibility. Only one
// first-group skill is required; complementary skills are not required.
function eligible(userId,roleDef,pace="normal") {
  if (!roleDef) return false;
  const actor=actorFor(userId);
  if (!actor) return false;
  const {first}=roleSkillGroups(roleDef);
  if (!first.length) return true;
  // Manual/unverified tools can satisfy alternative or first-listed tools.
  return first.some(skill=>!SKILLS[skill] || effectiveQualification(actor,skill,pace));
}
function pairedAdvantage(actor,roleDef,choice,pace="normal",confirmedTool=false,visibility=null,finder=false) {
  const {first,second}=roleSkillGroups(roleDef);
  if (!first.length || !second.length) return false;
  const selectedFirst=first.includes(choice),selectedSecond=second.includes(choice);
  if (!selectedFirst && !selectedSecond) return false;
  const qualifiedFirst=(selectedFirst ? [choice] : first)
    .some(skill=>skillCounts(actor,skill,pace,confirmedTool,visibility,finder));
  const qualifiedSecond=(selectedSecond ? [choice] : second)
    .some(skill=>skillCounts(actor,skill,pace,confirmedTool,visibility,finder));
  // Two independent qualifying skills: one from each group.
  return qualifiedFirst && qualifiedSecond;
}
function modeFor(actor,roleDef,choice,overloaded,pace="normal",confirmedTool=false,visibility=null,finder=false) {
  if (!actor) return {advantage:false,disadvantage:false};
  const basePair=pairedAdvantage(actor,roleDef,choice,pace,confirmedTool);
  const paired=pairedAdvantage(actor,roleDef,choice,pace,confirmedTool,visibility,finder);
  const slow=paceEffect(choice,pace)==="advantage";
  const penalty=visibilityPenalty(actor,choice,visibility,finder);
  // A visibility penalty cancels ordinary advantage, or imposes disadvantage
  // when there is none. A qualifying Expert pair can protect one tier;
  // Expertise alone still does not grant advantage. Disadvantage never stacks.
  if (penalty) {
    const protectedPair=paired && proficiencyAdvantageTier(actor,choice,pace)>=2;
    if (protectedPair) return {advantage:!overloaded,disadvantage:false};
    return {advantage:false,disadvantage:!(basePair || slow)};
  }
  const hasAdv=paired || slow;
  return {advantage:hasAdv && !overloaded,disadvantage:overloaded && !hasAdv};
}
function rollModeLabel(mode) {
  return mode.advantage ? "Advantage" : mode.disadvantage ? "Disadvantage" : "Normal";
}
function defaultPreview(actor,def,pace="normal",overloaded=false,visibility=null,finder=false) {
  const check=def?.checks?.[0];
  if (!actor || !check || check==="downtime") return null;
  const mode=modeFor(actor,def,check,overloaded,pace,false,visibility,finder);
  const {first,second}=roleSkillGroups(def);
  const pair=second.length>0;
  const firstCount=first.some(c=>skillCounts(actor,c,pace,false,visibility,finder));
  const secondCount=second.some(c=>skillCounts(actor,c,pace,false,visibility,finder));
  const unverified=pair && [...first,...second].some(c=>!SKILLS[c]);
  return {
    label:`${SKILLS[check] || OTHER[check] || check}: ${rollModeLabel(mode)}${visibilityPenalty(actor,check,visibility,finder) ? " · Visibility" : ""}`,
    state:mode.advantage?"advantage":mode.disadvantage?"disadvantage":"normal",
    pair:pair?`Pair ${Number(firstCount)+Number(secondCount)}/2${unverified?" · verify tool at roll":""}`:""
  };
}
function normalizedRoll(maybe) {
  if (Array.isArray(maybe)) return maybe.map(normalizedRoll).find(Boolean);
  if (!maybe || typeof maybe !== "object") return null;
  if (Number.isFinite(maybe.total) && Array.isArray(maybe.dice)) return maybe;
  for (const key of ["roll","rolls","result"]) {
    if (maybe[key]) { const found = normalizedRoll(maybe[key]); if (found) return found; }
  }
  return null;
}
function naturalFrom(roll) {
  const die = roll?.dice?.find(d => Number(d.faces) === 20);
  if (!die) return null;
  const kept = die.results?.find(r => r.active !== false && r.discarded !== true);
  return Number.isFinite(kept?.result) ? kept.result : null;
}
function skillBadges(actor, roleDef, pace="normal", visibility=null, finder=false) {
  return (roleDef?.checks || []).map(code => {
    const name = SKILLS[code] || OTHER[code] || code;
    const mandatory = roleSkillGroups(roleDef).first.includes(code);
    let state = "unknown", prefix = "?", explanation = actor ? "Check character sheet" : "No assigned character; assign one in Foundry User Configuration";
    let effect = "";
    if (SKILLS[code] && actor) {
      const rank = skillRank(actor,code);
      const training = rank >= 2 ? "Expertise" : rank >= 1 ? "Proficient" : rank > 0 ? "Half proficient" : "Untrained";
      if (rank >= 2) { state = "expertise"; prefix = "★"; }
      else if (rank >= 1) { state = "proficient"; prefix = "✓"; }
      else if (rank > 0) { state = "partial"; prefix = "½"; }
      else { state = "untrained"; prefix = "×"; }
      const impact=paceEffect(code,pace);
      if (impact === "advantage") {
        state = "favoured";
        effect = "PACE ADV";
        explanation = `${training}; Slow pace independently grants advantage on this check and counts toward paired skill requirements.`;
      } else if (impact === "disadvantage") {
        const qualifies=proficiencyAdvantageTier(actor,code,pace)>0;
        effect = rank >= 1 ? qualifies ? "COUNTS" : "OFFSET" : "";
        if (rank === 1) state = "suppressed";
        explanation = rank >= 2
          ? "Expertise still counts toward the two-skill requirement after one pace penalty. It does not grant role advantage without the required complementary skill."
          : rank >= 1
            ? "Pace offsets this ordinary proficiency for the two-skill advantage requirement; proficiency bonus remains on the roll."
            : rank >= 0.5 ? "Half proficiency meets the role requirement. It contributes no advantage."
            : "Untrained; the pace penalty does not impose disadvantage by itself.";
      } else {
        explanation = `${training}; ${rank >= 1 ? "counts toward a two-skill requirement, but does not grant advantage alone" : rank >= 0.5 ? "qualifies for role selection, but does not count toward paired advantage" : "does not count toward the skill pair"}.`;
      }
    } else if (code === "str") {
      state = "ability"; prefix = "–"; explanation = "Ability check; no skill proficiency needed";
    }
    const penalty=actor ? visibilityPenalty(actor,code,visibility,finder) : "";
    if (penalty) {
      const counts=skillCounts(actor,code,pace,false,visibility,finder);
      effect=counts ? "VIS COUNTS" : "VIS OFFSET";
      if (!counts) state="suppressed";
      explanation += "; "+penalty+" — "+(counts ? "still counts toward the skill pair" : "does not count toward paired advantage")+". Proficiency bonus unchanged.";
    }
    return {name, state, prefix, mandatory, explanation, effect};
  });
}
function roleDisplay(stage, key, actor, placeholder, pace="normal", overloaded=false, visibility=null) {
  const def=role(stage,key);
  const skills=skillBadges(actor,def,pace,visibility,stage==="finder");
  return {
    name:def?.name || placeholder, empty:!def, skills,
    favourable:skills.some(s=>s.state==="favoured"),
    penalized:skills.some(s=>s.state==="suppressed"),
    preview:defaultPreview(actor,def,pace,overloaded,visibility,stage==="finder")
  };
}
// Skill chips appear both in selected-role buttons and alongside every option in the picker.
function skillBadgesHTML(actor, def, pace="normal", visibility=null, finder=false) {
  return skillBadges(actor, def,pace,visibility,finder).map(({name,state,prefix,mandatory,explanation,effect}) =>
    `<span class="ce-skill ce-skill--${state}" title="${foundry.utils.escapeHTML(explanation)}${mandatory ? " · Required" : ""}"><span aria-hidden="true">${prefix}</span> ${foundry.utils.escapeHTML(name)}${effect ? ` <small class="ce-effect">${effect}</small>` : ""}${mandatory ? "<b aria-label=\"Required\">*</b>" : ""}</span>`
  ).join("");
}
function selectSimple(options, selected) {
  return options.map(item => ({id:item.id, label:item.name, selected:item.id === selected}));
}
function activeFinders(state) {
  return game.users.filter(user => !user.isGM && !state.excluded.includes(user.id))
    .map(user => assignment(state,user.id).finder).filter(Boolean);
}
function finderWait(state) {
  const duties = activeFinders(state);
  return ["scout","guide"].filter(duty => !duties.includes(duty))
    .map(duty => role("finder",duty).name).join(" and ");
}
function dutySlots(current, index, value) {
  const slots = [...(current || ["",""])];
  slots[index] = value;
  if (!slots[0] || slots[0] === "fullrest") slots[1] = "";
  return slots;
}
function siteOutcome(state) {
  const a = state.site.scout, b = state.site.guide;
  if (!a || !b) return null;
  const success = Number(a.total >= state.dc) + Number(b.total >= state.dc);
  return {
    successes:success,
    title: success === 2 ? "Good campsite — long rest" : success === 1 ?
      "Reasonable campsite — potential long rest" : "Poor campsite — short rest only",
    description: success === 1 ? "The GM decides whether a long rest is possible." :
      success === 2 ? "The campsite can support a long rest." : "Only a short rest is suitable."
  };
}
function isGMOnline() { return game.users.filter(u => u.active && u.isGM).length > 0; }
function isPrimaryGM() {
  const ids=game.users.filter(u=>u.active && u.isGM).map(u=>u.id).sort();
  return game.user.id === ids[0];
}
function notifyProblem(message) { ui.notifications.warn(message); }

async function save(next) {
  await game.settings.set(ID, "state", next);
  game.socket.emit(SOCKET, {kind:"refresh"});
  app?.render();
}
function mutate(action, payload) {
  // The GM is the sole writer of the shared state. Queue requests to avoid lost updates.
  writeQueue = writeQueue.then(async () => {
    if (!game.user.isGM) return;
    const state = safeState();
    const uid = String(payload.userId || "");
    const user = game.users.get(uid);
    const npc = state.npcSlots.find(entry => entry.id === uid);
    const actor = actorFor(uid, state);
    if (npc && !payload.fromGM) return;
    const gmOnly = ["participate","reopen","keep","addNpc","removeNpc","dc","chaos","pace","lighting","lightSource","visibilityEnabled","newRolls","resetAssignments","supply","resupply","supplyDown","supplyUp","reset"].includes(action);
    // Non-GM players are shown controls for their own rows only. Requests are checked
    // for known users and valid values; no client can directly modify world settings.
    if (gmOnly && !payload.fromGM) return;
    if (state.excluded.includes(uid) && ["assign","recordRoll"].includes(action)) return;
    if (action === "participate") {
      if (!user || user.isGM) return;
      state.excluded = state.excluded.filter(id => id !== uid);
      if (!payload.included) {
        state.excluded.push(uid);
        const a = state.assignments[uid];
        if (a?.finder) {
          state.site[a.finder] = null;
          state.site.outcome = null;
          a.finder = "";
        }
      }
    } else if (action === "keep" || action === "reopen") {
      if (payload.rollId !== state.rollId) return;
      const {stage,slot} = payload;
      if (stage === "supply") {
        if (action !== "reopen" || !state.supply.checked || state.supply.beforeCheck == null) return;
        state.supply.die = state.supply.beforeCheck;
        state.supply.checked = false;
        delete state.supply.beforeCheck;
      } else if (stage === "finder") {
        const duty = assignment(state,uid).finder;
        if (action !== "reopen" || state.site[duty]?.uid !== uid) return;
        state.site[duty] = null;
        state.site.outcome = null;
      } else {
        if (!["exploration","camp","watch"].includes(stage) || ![0,1].includes(slot)) return;
        const key = `${stage}:${uid}:${slot}`;
        const entry = state.history[key];
        if (!entry) return;
        if (action === "reopen") delete state.history[key];
        else delete entry.review;
      }
    } else if (action === "addNpc") {
      const selected = game.actors.get(payload.actorId);
      if (selected?.type !== "npc") return notifyProblem("Choose an NPC from the Actors directory.");
      if (state.npcSlots.some(entry => entry.actorId === selected.id)) return notifyProblem("That NPC already has an exploration slot.");
      state.npcSlots.push({id:"npc-" + foundry.utils.randomID(), actorId:selected.id, name:selected.name});
    } else if (action === "removeNpc") {
      if (!npc) return;
      state.npcSlots = state.npcSlots.filter(entry => entry.id !== uid);
      delete state.assignments[uid];
      for (const slot of [0, 1]) delete state.history[`exploration:${uid}:${slot}`];
    } else if (action === "assign") {
      if (npc ? !actor || !/^exploration[01]$/.test(payload.field) : !user || user.isGM) return;
      const field = String(payload.field || "");
      const value = String(payload.value || "");
      const a = structuredClone(assignment(state, uid));
      if (field === "finder") {
        if (value && !role("finder", value)) return;
        if (value && !actor) return notifyProblem("Assign a character to this player in Foundry User Configuration first.");
        if (value && !eligible(uid, role("finder",value),state.pace)) return notifyProblem(`${npc ? actor.name : user.name} does not meet the required skill with the selected pace.`);
        if (value && Object.entries(state.assignments).some(([otherId, other])=> otherId !== uid && other.finder === value)) return notifyProblem(`${role("finder",value).name} is already assigned.`);
        if (a.finder === value) return;
        if (a.finder) state.site[a.finder] = null;
        a.finder = value;
        state.site.outcome = null;
      } else if (field === "watch") {
        if (!WATCHES.some(w=>w.id === value)) return;
        if (value && !actor) return notifyProblem("Assign a character to this player in Foundry User Configuration first.");
        if (a.watch !== value) delete state.history[`watch:${uid}:0`];
        a.watch=value;
      } else if (/^(exploration|camp)[01]$/.test(field)) {
        const stage=field.replace(/[01]$/, ""), idx=Number(field.slice(-1));
        if (value && !role(stage,value)) return;
        if (value && !actor) return notifyProblem("Assign a character to this player in Foundry User Configuration first.");
        if (value && !eligible(uid,role(stage,value),state.pace)) return notifyProblem(`${npc ? actor.name : user.name} does not meet the required skill for ${role(stage,value).name} at the selected pace.`);
        const old = a[stage] || ["",""];
        const selected = dutySlots(old,idx,value);
        if (value && selected[1-idx] === value) return;
        if (stage === "camp" && idx === 1 && (selected[0] === "fullrest" || value === "fullrest")) return;
        a[stage]=selected;
        for (const slot of [0,1]) {
          const key = `${stage}:${uid}:${slot}`;
          const entry = state.history[key];
          if (!entry) continue;
          if (!selected[slot] || selected[slot] === "fullrest") delete state.history[key];
          else if (old[slot] !== selected[slot]) entry.review = "Duty changed";
          else if (!!old[1] !== !!selected[1] && !entry.skipped) {
            const def = role(stage,selected[slot]);
            const projected = entry.check && modeFor(actor,def,entry.check,!!selected[1],state.pace,entry.toolProficient,state,stage==="finder");
            if (!projected || rollModeLabel(projected) !== entry.mode) entry.review ||= "Second duty changed";
          }
        }
      } else return;
      state.assignments[uid]=a;
    } else if (action === "recordRoll") {
      if (npc ? !actor || payload.stage !== "exploration" : !user || user.isGM) return;
      if (!payload.na && !Number.isFinite(payload.total)) return;
      const stage = String(payload.stage || ""), slot = Number(payload.slot);
      const a = assignment(state,uid);
      if (payload.rollId !== state.rollId) return;
      if (!actor || (stage !== "watch" && !eligible(uid,role(stage,payload.role),state.pace))) return;
      if (stage === "finder") {
        if (finderWait(state) || !role("finder",a.finder) || payload.role !== a.finder) return;
        if (state.site[a.finder]) return;
        state.site[a.finder]={uid,total:Number(payload.total),natural:payload.natural ?? null};
        const outcome=siteOutcome(state);
        if (outcome) {
          state.site.outcome=outcome.title;
          await ChatMessage.create({content:`<strong>Find a campsite:</strong> ${foundry.utils.escapeHTML(outcome.title)}. ${foundry.utils.escapeHTML(outcome.description)} (DC ${state.dc}; Scout ${state.site.scout.total}, Guide ${state.site.guide.total}).`});
        }
      } else if ((stage === "exploration" || stage === "camp") && [0,1].includes(slot)) {
        if (a[stage]?.[slot] !== payload.role || !payload.role) return;
        const key=`${stage}:${uid}:${slot}`;
        if (state.history[key]) return;
        // N/A is legal only for Other Downtime, and consumes the daily check.
        if (payload.na && !(stage === "camp" && payload.role === "downtime")) return;
        state.history[key] = payload.na
          ? {skipped:true,total:null,natural:null}
          : {total:Number(payload.total),natural:payload.natural ?? null,check:payload.check,mode:payload.mode,toolProficient:!!payload.toolProficient};
      } else if (stage === "watch") {
        if (!a.watch || payload.role !== a.watch) return;
        const key=`watch:${uid}:0`;
        if (state.history[key]) return;
        state.history[key]={total:Number(payload.total),natural:payload.natural ?? null};
      } else return;
    } else if (action === "dc") {
      const dc=Number(payload.value);
      if (!DC_LABELS.some(v=>v.value===dc)) return;
      state.dc=dc; state.site.outcome=siteOutcome(state)?.title ?? null;
    } else if (action === "chaos") {
      const chaos=Number(payload.value);
      if (!Number.isInteger(chaos) || chaos < 0 || chaos > 9) return;
      state.chaos=chaos;
    } else if (action === "pace") {
      const pace=String(payload.value || "");
      if (!PACES.some(p => p.id === pace)) return;
      // A changed pace affects subsequent checks, never rerolls already completed.
      state.pace=pace;
    } else if (action === "lighting" || action === "lightSource") {
      const options=action==="lighting" ? LIGHTING : LIGHT_SOURCES;
      if (!options.some(option=>option.id===payload.value)) return;
      state[action]=payload.value;
    } else if (action === "visibilityEnabled") {
      if (typeof payload.value!=="boolean") return;
      state.visibilityEnabled=payload.value;
    } else if (["newRolls", "resetAssignments", "reset"].includes(action)) {
      state.rollId = foundry.utils.randomID();
      state.history = {};
      state.site = {scout:null, guide:null, outcome:null};
      state.supply.checked = false;
      delete state.supply.beforeCheck;
      if (action !== "newRolls") state.assignments = {};
      if (action === "reset") { state.pace="normal"; state.lighting="bright"; state.lightSource="none"; }
    } else if (action === "supplyDown" || action === "supplyUp") {
      const index=SUPPLY_SIZES.indexOf(state.supply.die);
      if (index < 0) return;
      const next=SUPPLY_SIZES[index+(action === "supplyDown" ? 1 : -1)];
      if (next === undefined) return;
      state.supply.die=next;
      // A world event must not be undone by reopening an older roll.
      delete state.supply.beforeCheck;
    } else if (action === "resupply") {
      const die=Number(payload.value);
      if (![8,10,12].includes(die)) return;
      state.supply.die=die;
      if (state.supply.checked) state.supply.beforeCheck=die;
      // Resupply does not grant a second supply check before New Rolls.
    } else if (action === "supply") {
      if (state.supply.checked || state.supply.die === 0) return;
      const die=state.supply.die;
      const situational = payload.situational ?? 0;
      if (!Number.isSafeInteger(situational)) return notifyProblem("Enter a whole-number situational bonus.");
      const roll=await new Roll(situational ? `1d${die}+@situational` : `1d${die}`,{situational}).evaluate();
      await roll.toMessage({flavor:`Supply die (d${die})`, speaker:{alias:"Party supplies"}});
      state.supply.beforeCheck=die;
      state.supply.checked=true;
      if (roll.total <= 2) state.supply.die=SUPPLY_SIZES[SUPPLY_SIZES.indexOf(die)+1] ?? 0;
      await ChatMessage.create({content:roll.total <= 2 ? `<strong>Supplies shrink:</strong> d${die} → ${state.supply.die ? `d${state.supply.die}` : "depleted"}.` : `<strong>Supplies hold:</strong> still d${die}.`});
    } else return;
    await save(state);
  }).catch(error => console.error(`${ID} | State update failed`, error));
  return writeQueue;
}
function send(action,payload={}) {
  if (!game.user.isGM && !isGMOnline()) return notifyProblem("A GM must be online to save party assignments or results.");
  // fromGM is only supplied locally by a GM; remote clients cannot request GM actions through the UI.
  if (game.user.isGM) return mutate(action,{...payload,fromGM:true});
  game.socket.emit(SOCKET,{kind:"request",action,payload});
}

class CampBoard extends HandlebarsApplicationMixin(ApplicationV2) {
  // ApplicationV2 replaces the board HTML on every state update, so restore
  // each client's own scroll position and expanded reference sections. This
  // runs for role changes, dice rolls, supply checks, and remote refreshes.
  _activeTab = "exploration";

  _selectTab(name) {
    this._activeTab = name;
    for (const button of this.element.querySelectorAll("[data-ce-tab]")) {
      button.setAttribute("aria-pressed", String(button.dataset.ceTab === name));
    }
    for (const panel of this.element.querySelectorAll("[data-ce-panel]")) {
      panel.hidden = panel.dataset.cePanel !== name;
    }
  }

  _captureBoardView() {
    const root=this.element;
    if (!root) return null;
    const board=root.querySelector(".ce-board");
    const content=root.querySelector(".window-content");
    if (!board) return null;
    return {
      bonuses:new Map([...root.querySelectorAll("[data-ce-bonus]")].map(el=>[el.dataset.ceBonus,el.value])),
      boardTop:board.scrollTop, boardLeft:board.scrollLeft,
      contentTop:content?.scrollTop ?? 0,
      tableLefts:[...root.querySelectorAll(".ce-scroll")].map(el=>el.scrollLeft),
      referenceOpen:[...root.querySelectorAll("details.ce-reference")].map(el=>el.open)
    };
  }
  _restoreBoardView() {
    const view=this._boardView;
    this._boardView=null;
    if (!view || !this.element) return;
    const root=this.element;
    for (const input of root.querySelectorAll("[data-ce-bonus]")) {
      input.value = view.bonuses.get(input.dataset.ceBonus) ?? "";
    }
    // Expand references first: opening details changes document height.
    root.querySelectorAll("details.ce-reference").forEach((el,i)=>{
      if (i < view.referenceOpen.length) el.open=view.referenceOpen[i];
    });
    root.querySelectorAll(".ce-scroll").forEach((el,i)=>{
      if (i < view.tableLefts.length) el.scrollLeft=view.tableLefts[i];
    });
    const content=root.querySelector(".window-content");
    if (content) content.scrollTop=view.contentTop;
    const board=root.querySelector(".ce-board");
    if (board) {
      board.scrollTop=view.boardTop;
      board.scrollLeft=view.boardLeft;
    }
  }
  async _preRender(context, options) {
    this._boardView=this._captureBoardView();
    await super._preRender(context,options);
  }
  static DEFAULT_OPTIONS = {
    id:"camp-exploration-board",
    classes:["camp-exploration"],
    window:{title:"Camp & Exploration",icon:"fa-solid fa-campground",resizable:true},
    position:{width:1040,height:760}
  };
  static PARTS={board:{template:`modules/${ID}/templates/board.hbs`}};
  async _prepareContext(options) {
    const context=await super._prepareContext(options);
    const state=safeState();
    const users = game.users.filter(u=>!u.isGM).sort((a,b)=>a.name.localeCompare(b.name));
    const npcs = state.npcSlots.map(slot => ({id:slot.id, name:game.actors.get(slot.actorId)?.name ?? slot.name, isNpc:true}));
    const roster = users.map(u=>({id:u.id,name:u.name,included:!state.excluded.includes(u.id)}));
    const missingFinder = finderWait(state);
    const explorers = [...users.filter(u=>!state.excluded.includes(u.id)), ...npcs].map(user=>{
      const a=assignment(state,user.id), actor=actorFor(user.id,state);
      const editable=game.user.isGM || game.user.id === user.id;
      const hist=(stage,slot)=>state.history[`${stage}:${user.id}:${slot}`];
      const choices=(stage,idx)=>roleDisplay(stage,a[stage]?.[idx] || "",actor,
        idx ? "— No second duty —" : "— Choose a role —",state.pace,
        (a[stage]||[]).filter(Boolean).length > 1,state);
      const rolled0=hist("exploration",0),rolled1=hist("exploration",1),rolledC0=hist("camp",0),rolledC1=hist("camp",1);
      const blocked = (stage,key) => !!key && !eligible(user.id,role(stage,key),state.pace);
      const expBlocked0=blocked("exploration",a.exploration?.[0]), expBlocked1=blocked("exploration",a.exploration?.[1]);
      const campBlocked0=blocked("camp",a.camp?.[0]), campBlocked1=blocked("camp",a.camp?.[1]);
      const finderBlocked=blocked("finder",a.finder);
      return {
        expBlocked0,expBlocked1,campBlocked0,campBlocked1,finderBlocked,
        expReview0:rolled0?.review,expReview1:rolled1?.review,campReview0:rolledC0?.review,campReview1:rolledC1?.review,
        fullRest:a.camp?.[0]==="fullrest",
        id:user.id,name:user.name,isNpc:!!user.isNpc,active:user.active,actorName:actor?.name || "No assigned character",
        editable,hasActor:!!actor,watchSkill:skillBadges(actor,{checks:["prc"]},state.pace,state)[0],
        visibilityLabel:state.visibilityEnabled && actor ? `${LIGHTING.find(v=>v.id===effectiveLight(actor,state))?.name || "Bright Light"}${senseRange(actor,"darkvision")>0 ? ` · Darkvision ${senseRange(actor,"darkvision")}` : ""}` : "",
        canPickExploration1:editable && !!a.exploration?.[0],
        canPickCamp1:editable && !!a.camp?.[0] && a.camp[0]!=="fullrest",
        exploration0:choices("exploration",0),exploration1:choices("exploration",1),
        camp0:choices("camp",0),camp1:choices("camp",1),
        hasExploration0:!!a.exploration?.[0],hasExploration1:!!a.exploration?.[1],
        hasCamp0:!!a.camp?.[0],hasCamp1:!!a.camp?.[1],
        canRollExp0:!expBlocked0&&editable&&!!actor&&!!a.exploration?.[0]&&!rolled0,
        canRollExp1:!expBlocked1&&editable&&!!actor&&!!a.exploration?.[1]&&!rolled1,
        canRollCamp0:!campBlocked0&&editable&&!!actor&&!!a.camp?.[0]&&!rolledC0&&a.camp[0]!=="fullrest",
        canRollCamp1:!campBlocked1&&editable&&!!actor&&!!a.camp?.[1]&&!rolledC1&&a.camp[1]!=="fullrest",
        expResult0:rolled0?.total,expResult1:rolled1?.total,
        campResult0:rolledC0?.skipped?"N/A":rolledC0?.total,
        campResult1:rolledC1?.skipped?"N/A":rolledC1?.total,
        expRolled0:!!rolled0,expRolled1:!!rolled1,campRolled0:!!rolledC0,campRolled1:!!rolledC1,
        finder:roleDisplay("finder",a.finder || "",actor,"— Not finding —",state.pace,false,state),
        watch:selectSimple(WATCHES,a.watch||""),
        finderSelected:!!a.finder,
        finderRolled:!!(a.finder && state.site[a.finder]),
        finderTotal:a.finder && state.site[a.finder] ? state.site[a.finder]?.total : null,
        canRollFinder:!missingFinder&&!finderBlocked&&editable&&!!actor&&!!a.finder&&!(state.site[a.finder]),
        canRollWatch:editable&&!!actor&&!!a.watch&&!hist("watch",0),
        watchRolled:!!hist("watch",0),watchResult:hist("watch",0)?.total,
        note: !actor ? "Assign a character in User Configuration to enable rolls." : ""
      };
    });
    const players=explorers.filter(row=>!row.isNpc);
    const finders=players.filter(p=>p.finderSelected).length;
    const explorationAssigned=explorers.filter(p=>p.hasExploration0).length;
    const campAssigned=players.filter(p=>p.hasCamp0).length;
    function progress(rows, rolled, review) {
      const waiting = rows.filter(row=>!row[rolled] || row[review]);
      return {done:rows.length-waiting.length,total:rows.length,waiting:waiting.map(row=>row.name).join(", ")};
    }
    const progressByStage = {
      expPrimary:progress(explorers,"expRolled0","expReview0"),
      expSecondary:progress(explorers.filter(row=>row.hasExploration1),"expRolled1","expReview1"),
      campPrimary:progress(players.filter(row=>!row.fullRest),"campRolled0","campReview0"),
      campSecondary:progress(players.filter(row=>row.hasCamp1),"campRolled1","campReview1")
    };
    const outcome=siteOutcome(state);
    return {
      roster,missingFinder,...progressByStage,canReopenSupply:state.supply.checked && state.supply.beforeCheck != null,
      ...context, rollId:state.rollId, dc:state.dc,chaos:state.chaos,players,explorers,explorerCount:explorers.length,gm:game.user.isGM,
      pace:state.pace,paceOptions:PACES.map(p=>({...p,selected:state.pace===p.id})),
       visibilityEnabled:state.visibilityEnabled, lightingOptions:LIGHTING.map(o=>({...o,selected:state.lighting===o.id})),
       lightSourceOptions:LIGHT_SOURCES.map(o=>({...o,selected:state.lightSource===o.id})),
      dcOptions:DC_LABELS.map(dc=>({...dc,selected:state.dc===dc.value})),
      supplyDie:state.supply.die,supplyExhausted:!state.supply.die,
      supplyRolled:state.supply.checked,
       canDecreaseSupply:game.user.isGM&&SUPPLY_SIZES.indexOf(state.supply.die)>=0&&state.supply.die!==0,
       canIncreaseSupply:game.user.isGM&&SUPPLY_SIZES.indexOf(state.supply.die)>0,
      supplyOptions:[12,10,8].map(d=>({value:d,label:`d${d}`,selected:state.supply.die===d})),
      canRollSupply:game.user.isGM&&!state.supply.checked&&!!state.supply.die,
      finderCount:finders,findersReady:finders===2,siteOutcome:outcome,
      playerCount:players.length, explorationAssigned, campAssigned,
      explorationRoles:guidance("exploration"),campRoles:guidance("camp"),finderRoles:guidance("finder"),
      watchNames:WATCHES.filter(w=>w.id).map(w=>({
        id:w.id,name:w.name,players:players.filter(p=>assignment(state,p.id).watch===w.id).map(p=>p.name).join(", ") || "Unassigned"
      }))
    };
  }
  _onRender(context, options) {
    super._onRender(context,options);
    this._selectTab(this._activeTab);
    this._restoreBoardView();
    for (const button of this.element.querySelectorAll("[data-ce-tab]")) {
      button.addEventListener("click", () => this._selectTab(button.dataset.ceTab));
    }
    const root=this.element;
    const dropZone = root.querySelector("[data-ce-npc-drop]");
    if (game.user.isGM && dropZone) {
      dropZone.addEventListener("dragover", event => event.preventDefault());
      dropZone.addEventListener("drop", async event => {
        event.preventDefault();
        event.stopPropagation();
        let data;
        try { data = JSON.parse(event.dataTransfer.getData("text/plain")); }
        catch { return notifyProblem("Drop an NPC from the Actors directory."); }
        if (data?.type !== "Actor" || typeof data.uuid !== "string") return notifyProblem("Drop an NPC from the Actors directory.");
        const actor = await fromUuid(data.uuid);
        if (!actor || game.actors.get(actor.id) !== actor) return notifyProblem("Drop a world NPC from the Actors directory.");
        await send("addNpc", {actorId:actor.id});
      });
    }
    root.querySelectorAll("[data-ce-field]").forEach(el=>el.addEventListener("change",event=>{
      const target=event.currentTarget;
      const field=target.dataset.ceField;
      if (field === "participating") send("participate",{userId:target.dataset.userId,included:target.checked});
      else if (field === "visibilityEnabled") send(field,{value:target.checked});
       else if (["dc","chaos","pace","lighting","lightSource"].includes(field)) send(field,{value:target.value});
      else if (field === "resupply") send("resupply",{value:target.value});
      else send("assign",{userId:target.dataset.userId,field,value:target.value});
    }));
    root.querySelectorAll("[data-ce-action]").forEach(el=>el.addEventListener("click",async event=>{
      const target=event.currentTarget;
      const action=target.dataset.ceAction;
      let situational = 0;
      if (action === "roll" || action === "supply") {
        const input = target.parentElement.querySelector("[data-ce-bonus]");
        if (input) {
          situational = input.value === "" ? 0 : input.valueAsNumber;
          if (!input.reportValidity() || !Number.isSafeInteger(situational)) return notifyProblem("Enter a whole-number situational bonus.");
        }
      }
      if (action === "keep" || action === "reopen") {
        if (!game.user.isGM) return;
        await send(action,{userId:target.dataset.userId,stage:target.dataset.stage,slot:Number(target.dataset.slot||0),rollId:context.rollId});
      }
      else if (action === "add-npc") await this._chooseNpc();
      else if (action === "remove-npc") await send("removeNpc", {userId:target.dataset.userId});
      else if (action === "show-players") await showBoardToPlayers();
       else if (action === "pick-role") await this._pickRole(target.dataset.userId,target.dataset.ceField);
      else if (action === "roll") await this._roll(target.dataset.userId,target.dataset.stage,Number(target.dataset.slot||0),situational);
      else if (action === "rest") await this._restParty();
      else if (["supply","supplyDown","supplyUp","newRolls","resetAssignments","reset"].includes(action)) {
        if (!game.user.isGM) return;
        if (["resetAssignments","newRolls","reset"].includes(action)) {
          const question = action === "resetAssignments"
            ? "Clear all duties, finder roles, watches and recorded checks? This also reopens the supply check."
            : action === "reset" ? "Start a new expedition? This clears all assignments and recorded rolls."
            : "Clear all recorded checks and allow new rolls using the current assignments?";
          if (!await DialogV2.confirm({window:{title:"Confirm journey change"},content:`<p>${question}</p>`})) return;
        }
        await send(action, action === "supply" ? {situational} : {});
      }
    }));
  }
  async _chooseNpc() {
    if (!game.user.isGM) return;
    const used = new Set(safeState().npcSlots.map(slot => slot.actorId));
    const actors = game.actors.filter(actor => actor.type === "npc" && !used.has(actor.id))
      .sort((a,b) => a.name.localeCompare(b.name));
    if (!actors.length) return notifyProblem("No more NPCs are available in the Actors directory.");
    const options = actors.map(actor => `<option value="${actor.id}">${foundry.utils.escapeHTML(actor.name)}</option>`).join("");
    const choice = await DialogV2.input({window:{title:"Add exploration NPC"},
      content:`<label>NPC actor <select name="actorId">${options}</select></label>`, ok:{label:"Add NPC"}});
    if (choice?.actorId) await send("addNpc", {actorId:choice.actorId});
  }
  async _pickRole(userId,field) {
    if (!game.user.isGM && userId !== game.user.id) return;
    const state = safeState();
    const match=/^(exploration|camp)([01])$/.exec(field);
    const stage = field === "finder" ? "finder" : match?.[1];
    if (!stage) return;
    const actor=actorFor(userId), a=assignment(state,userId);
    const selected=field === "finder" ? a.finder : a[stage]?.[Number(match[2])] || "";
    const name=game.users.get(userId)?.name || actor?.name || "NPC";
    if (match?.[2] === "1" && (!a[stage]?.[0] || (stage === "camp" && a[stage][0] === "fullrest")))
      return notifyProblem("Choose an active primary duty before adding a second duty.");
    const emptyLabel = field === "finder" ? "Not finding campsite" : field.endsWith("1") ? "No second duty" : "Not assigned";
    const options=[{id:"",name:emptyLabel},...CATALOG[stage]];
    const unavailable=[];
    const rows=options.map(def=>{
      const allowed=!def.id || eligible(userId,def,state.pace);
      const conflicting=stage === "finder" && !!def.id && Object.entries(state.assignments)
        .some(([id,entry])=>id!==userId && entry.finder===def.id);
      const duplicate=!!def.id && !!match && a[stage]?.[1-Number(match[2])]===def.id;
      const secondFullRest=!!match && match[1] === "camp" && match[2] === "1" && def.id === "fullrest";
      const blocked=!!def.id && (conflicting || duplicate || !allowed || secondFullRest);
      const badges=skillBadges(actor,def,state.pace,state,stage==="finder");
      const highlight=badges.some(b=>b.state==="favoured") ? " ce-role-favoured"
        : badges.some(b=>b.state==="suppressed") ? " ce-role-penalized" : "";
      const reason=!def.id ? "" : !actor ? "No assigned character" : conflicting ? "Already assigned" : duplicate ? "Already selected" : !allowed ? "First-group skill needs at least half proficiency" : secondFullRest ? "Not a second duty" : "";
      const proposed = match ? dutySlots(a[stage],Number(match[2]),def.id) : [];
      const preview = defaultPreview(actor,def,state.pace,proposed.filter(Boolean).length>1,state,stage==="finder");
      const row = `<label class="ce-role-option${blocked ? " ce-role-unavailable" : ""}${highlight}">
        <input type="radio" name="role" value="${def.id}" ${def.id === selected ? "checked" : ""} ${blocked ? "disabled" : ""}/>
        <span class="ce-role-option-body"><span class="ce-role-option-head"><strong>${foundry.utils.escapeHTML(def.name)}</strong>${reason ? `<em>${reason}</em>` : ""}</span>
        ${def.note ? `<span class="ce-role-note">${foundry.utils.escapeHTML(def.note)}</span>` : ""}
        <span class="ce-skill-row">${skillBadgesHTML(actor,def,state.pace,state,stage==="finder")}</span>
        ${preview ? `<small class="ce-role-preview">${foundry.utils.escapeHTML(preview.label)}${preview.pair ? ` · ${foundry.utils.escapeHTML(preview.pair)}` : ""}</small>` : ""}</span>
      </label>`;
      if (!blocked) return row;
      unavailable.push(row);
      return "";
    }).join("");
    const result=await DialogV2.input({window:{title:`Choose ${stage === "finder" ? "campsite finder" : stage} role — ${name}`},
      content:`<div class="ce-role-dialog">
        <p class="ce-role-intro">Skills for <strong>${foundry.utils.escapeHTML(actor?.name || "an unassigned character")}</strong> · <strong>${foundry.utils.escapeHTML(state.pace.toUpperCase())}</strong> pace.</p>
        ${!actor ? `<p class="ce-correction">No character is assigned to this user. In Foundry, right-click the player in the Players list, choose User Configuration and select their character. An open character sheet or selected token is not an assignment.</p>` : ""}
        <details class="ce-picker-help"><summary>Skill badges and advantage rules</summary>
        <div class="ce-role-legend" aria-label="Skill suitability legend">
          <span class="ce-skill ce-skill--partial">½ Role eligible · no paired ADV</span>
          <span class="ce-skill ce-skill--proficient">✓ Qualifies</span>
          <span class="ce-skill ce-skill--suppressed">✓ OFFSET · does not count</span>
          <span class="ce-skill ce-skill--expertise">★ COUNTS · Expertise</span>
          <span class="ce-skill ce-skill--favoured">▲ PACE ADV · Slow</span>
        </div>
        <p class="ce-role-help">* First-group skill: one marked skill at half proficiency or better permits selection (or an eligible pace/manual alternative). Complementary skills are optional and only needed for paired advantage. Pace and visibility may offset advantage but do not remove proficiency. A second duty is a separate penalty.</p>
        </details>
        <div class="ce-role-choices">${rows}${unavailable.length ? `<details><summary>Show unavailable (${unavailable.length})</summary>${unavailable.join("")}</details>` : ""}</div>
      </div>`,
      ok:{label:"Assign role"}});
    if (!result || typeof result.role !== "string") return;
    if (result.role === selected) return;
    const chosen=role(stage,result.role);
    if (chosen && !actorFor(userId)) return notifyProblem("Assign a character in Foundry User Configuration first.");
    if (chosen && !eligible(userId,chosen,state.pace)) return notifyProblem("Required skill is not suitable at the selected pace.");
    if (chosen && stage === "finder" && Object.entries(safeState().assignments).some(([id,x])=>id!==userId && x.finder===result.role))
      return notifyProblem("This campsite-finding role is already assigned.");
    await send("assign",{userId,field,value:result.role});
  }
  async _restParty() {
    if (!game.user.isGM) return;
    // Unique assigned character documents; never rest NPCs or the same actor twice.
    const actors=[...new Map(game.users.filter(user=>!user.isGM && user.character?.type === "character")
      .map(user=>[user.character.uuid || user.character.id,user.character])).values()];
    if (!actors.length) return notifyProblem("No player characters are assigned to non-GM users.");
    const choice=await DialogV2.input({window:{title:"Party rest — GM only"},
      content:`<div class="form-group"><label>Rest type</label><select name="restType"><option value="short">Short rest</option><option value="long">Long rest</option></select></div><p>Apply the selected D&D 5e rest to ${actors.length} assigned player character(s). Short rests may open each character's Hit Dice dialog.</p>`,
      ok:{label:"Continue"}});
    const kind=choice?.restType;
    if (!["short","long"].includes(kind)) return;
    const names=actors.map(actor=>foundry.utils.escapeHTML(actor.name)).join(", ");
    const confirmed=await DialogV2.confirm({window:{title:`Confirm ${kind} rest`},
      content:`<p>Apply a <strong>${kind} rest</strong> to ${actors.length} character(s): ${names}?</p><p>This updates character resources and cannot be undone by Reset Assignments.</p>`});
    if (!confirmed) return;
    let completed=0,skipped=0;
    const failed=[];
    for (const actor of actors) {
      try {
        const method=kind === "short" ? actor.shortRest : actor.longRest;
        if (typeof method !== "function") throw new Error("D&D 5e rest API unavailable");
        const options=kind === "short" ? {dialog:true,chat:true} : {dialog:false,chat:true,newDay:true};
        const result=await method.call(actor,options);
        if (result === false || result === null) skipped++;
        else completed++;
      } catch (error) { failed.push(actor.name); console.error(`${ID} | Rest failed for ${actor.name}`,error); }
    }
    await ChatMessage.create({content:`<strong>Party ${kind} rest:</strong> ${completed} character(s) completed, ${skipped} cancelled${failed.length ? `; failed: ${foundry.utils.escapeHTML(failed.join(", "))}` : ""}.`});
    if (failed.length) notifyProblem(`Rest failed for ${failed.join(", ")}; see console.`);
  }
  async _roll(userId,stage,slot,situational=0) {
    if (!game.user.isGM && userId !== game.user.id) return;
    const state=safeState();
    const a=assignment(state,userId),actor=actorFor(userId);
    if (!actor) return notifyProblem("Assign a D&D 5e character to this player first.");
    let key=stage==="finder" ? a.finder : stage==="watch" ? a.watch : a[stage]?.[slot];
    if(!key) return;
    const roleDef=stage === "watch" ? {id:"watch",name:"Campsite Watch",checks:["prc"],required:"prc"} : role(stage,key);
    if (!roleDef || roleDef.id === "fullrest") return;
    const rollId=state.rollId;
    if (state.excluded.includes(userId)) return;
    if (stage !== "watch" && !eligible(userId,roleDef,state.pace)) return notifyProblem("Choose an eligible duty for the current pace.");
    if(stage === "finder" && finderWait(state))
      return notifyProblem("Exactly two players must find the campsite: one Scout and one Guide.");
    if(stage === "finder" && state.site[key]) return;
    if(stage !== "finder" && state.history[`${stage}:${userId}:${slot}`]) return;
    const overloaded=(stage==="exploration" || stage==="camp") && (a[stage]||[]).filter(Boolean).length > 1;
    const checks=stage === "camp" && roleDef.id === "downtime"
      ? ["na",...Object.keys(SKILLS)] : roleDef.checks;
    let check=checks[0],manualToolProficient=false;
    if (checks.length > 1) {
      const optionsHtml=checks.map(c=>{
        const label=SKILLS[c] || OTHER[c] || c;
        const mode=c==="na" ? null : modeFor(actor,roleDef,c,overloaded,state.pace,false,state,stage==="finder");
        return `<option value="${c}">${foundry.utils.escapeHTML(label)}${mode ? ` — ${rollModeLabel(mode)}` : ""}</option>`;
      }).join("");
      const {first,second}=roleSkillGroups(roleDef);
      const manualGroup=[...first,...second].some(c=>["navigator","tools","herbalism","map"].includes(c));
      const toolOption=manualGroup
        ? '<div class="form-group"><label><input type="checkbox" name="toolProficient" value="true"> Confirm proficiency with the relevant tools or map</label><small>Tick only if proficient; tool proficiency is not verified automatically.</small></div>'
        : "";
      const choice=await DialogV2.input({window:{title:`${roleDef.name} — choose check`},
        content:`<p>${foundry.utils.escapeHTML(roleDef.note || "")}</p>${state.visibilityEnabled ? `<p>Effective visibility: ${LIGHTING.find(o=>o.id===effectiveLight(actor,state))?.name}. ${foundry.utils.escapeHTML(visibilityPenalty(actor,"ste",state)||"")}</p>` : ""}<div class="form-group"><label>Roll using</label><select name="choice">${optionsHtml}</select></div>${toolOption}`,ok:{label:"Continue"}});
      if (!choice?.choice || !checks.includes(choice.choice)) return;
      check=choice.choice;
      manualToolProficient=choice.toolProficient===true || choice.toolProficient==="true" || choice.toolProficient==="on";
    }
    // N/A downtime deliberately avoids skill/modifier dialogs and dice rolls.
    if (stage === "camp" && roleDef.id === "downtime" && check === "na") {
      await ChatMessage.create({content:`<strong>${foundry.utils.escapeHTML(actor.name)} — Other Downtime:</strong> No check required (N/A).`,speaker:ChatMessage.getSpeaker({actor})});
      await send("recordRoll",{userId,stage,slot,role:key,rollId,na:true});
      return;
    }
    const mode=modeFor(actor,roleDef,check,overloaded,state.pace,manualToolProficient,state,stage==="finder");
    // Role advantage requires the mandatory skill and a qualifying paired
    // skill; the pace can suppress the second skill even if proficient.
    const config = {options:mode};
    if (situational) config.parts = [String(situational)];
    let result;
    try {
      if (SKILLS[check] && typeof actor.rollSkill === "function") {
        result=normalizedRoll(await actor.rollSkill({skill:check,rolls:[config]}));
      } else if (check==="str" && typeof actor.rollAbilityCheck === "function") {
        result=normalizedRoll(await actor.rollAbilityCheck({ability:"str",rolls:[config]}));
      } else {
        const form=await DialogV2.input({window:{title:`${roleDef.name} — manual modifier`},content:`<p>${foundry.utils.escapeHTML(OTHER[check]||check)}: enter the total modifier, including ability, proficiency and any tool bonuses.</p><div class="form-group"><label>Modifier</label><input type="number" name="bonus" value="0" /></div>`,ok:{label:"Roll"}});
        if(!form) return;
        const bonus=Number(form.bonus);
        if(!Number.isFinite(bonus) || Math.abs(bonus)>100) return notifyProblem("Invalid modifier.");
        const formula=mode.advantage?"2d20kh1+@bonus":mode.disadvantage?"2d20kl1+@bonus":"1d20+@bonus";
        result=await new Roll(situational ? `${formula}+@situational` : formula,{bonus,situational}).evaluate();
        await result.toMessage({flavor:`${actor.name} · ${roleDef.name} (${OTHER[check] || check})`,speaker:ChatMessage.getSpeaker({actor})});
      }
    } catch(error) {console.error(`${ID} | Roll failed`,error);return ui.notifications.error(`Unable to roll ${roleDef.name}; see console.`);}
    if(!result || !Number.isFinite(result.total)) return notifyProblem("The roll was cancelled or returned no total.");
    const natural=naturalFrom(result);
    if(natural===1 || natural===20) {
      await ChatMessage.create({content:`<strong>${foundry.utils.escapeHTML(roleDef.name)}:</strong> natural ${natural}. ${natural===1 ? "A complication may occur" : "An opportunity may arise"} — GM adjudicates; no effect applied automatically.`,speaker:ChatMessage.getSpeaker({actor})});
    }
    send("recordRoll",{userId,stage,slot,role:key,rollId,total:result.total,natural,check,mode:rollModeLabel(mode),toolProficient:manualToolProficient});
  }
}

Hooks.once("init",()=>{
  game.settings.register(ID,"state",{name:"Camp & Exploration state",scope:"world",config:false,type:Object,default:foundry.utils.deepClone(DEFAULT_STATE)});
  // World-scoped GM-only signal to open clients' local boards.
  game.settings.register(ID,"openRequest",{name:"Open Camp Board for Players",scope:"world",config:false,type:String,default:""});
  game.keybindings.register(ID,"openBoard",{name:"Open Camp & Exploration",editable:[{key:"KeyJ",modifiers:["SHIFT"]}],onDown:()=>{openBoard();return true;},restricted:false});
});
Hooks.once("ready",()=>{
  game.socket.on(SOCKET,(data)=>{
    if (data?.kind==="refresh") {app?.render();return;}
    if (data?.kind==="request" && game.user.isGM && isPrimaryGM()) {
      // Only assignment and completed-roll reports are accepted over the player socket.
      if (["assign","recordRoll"].includes(data.action)) mutate(data.action,{...data.payload,fromGM:false});
    }
  });
  Hooks.on("updateActor",()=>app?.render());
  Hooks.on("updateUser",()=>app?.render());
  Hooks.on("deleteActor",()=>app?.render());
  Hooks.on("updateSetting",(setting)=>{
    if(setting.key===`${ID}.state`)app?.render();
    if(setting.key===`${ID}.openRequest` && !game.user.isGM)openBoard();
  });
  game.modules.get(ID).api={
    open:openBoard,
    openForPlayers:showBoardToPlayers,
    resetAssignments:()=>game.user.isGM ? mutate("resetAssignments",{fromGM:true}) : notifyProblem("GM only."),
    newRolls:()=>game.user.isGM ? mutate("newRolls",{fromGM:true}) : notifyProblem("GM only."),
    // Compatibility for existing world macros.
    resetDay:()=>game.user.isGM ? mutate("resetAssignments",{fromGM:true}) : notifyProblem("GM only."),
    adjustSupply:(direction)=>game.user.isGM&&["up","down"].includes(direction) ? mutate(direction==="up"?"supplyUp":"supplyDown",{fromGM:true}) : notifyProblem("GM only; use up or down."),
    setPace:(pace)=>game.user.isGM ? mutate("pace",{fromGM:true,value:pace}) : notifyProblem("GM only."),
    setLighting:(value)=>game.user.isGM ? mutate("lighting",{fromGM:true,value}) : notifyProblem("GM only."),
    setLightSource:(value)=>game.user.isGM ? mutate("lightSource",{fromGM:true,value}) : notifyProblem("GM only."),
    setVisibilityEnabled:(value)=>game.user.isGM ? mutate("visibilityEnabled",{fromGM:true,value}) : notifyProblem("GM only."),
    nextDay:()=>game.user.isGM ? mutate("newRolls",{fromGM:true}) : notifyProblem("GM only.")
  };
  // Persistent button beside the chat entry for both GMs and players.
  Hooks.on("renderChatLog",(_app,html)=>addLauncher(html));
  Hooks.on("renderChatPopout",(_app,html)=>addLauncher(html));
  // Foundry v14 uses ChatLogV2 and may not emit the legacy hook.
  Hooks.on("renderChatLogV2",(_app,html)=>addLauncher(html));
  // Also provide a stable macro/API entry point if chat DOM changes.
});
function openBoard() {
  if(!app) app=new CampBoard();
  const rendering=app.render({force:true});
  Promise.resolve(rendering).then(()=>app?.bringToFront?.()).catch(error=>console.warn(`${ID} | Could not focus board`,error));
  return rendering;
}
async function showBoardToPlayers() {
  if(!game.user?.isGM)return notifyProblem("Only a GM can open the board for all players.");
  const connected=game.users.filter(user=>user.active && !user.isGM);
  if(!connected.length)return notifyProblem("No players are currently connected.");
  // GM-authenticated world setting; a new value always triggers a fresh update.
  await game.settings.set(ID,"openRequest",foundry.utils.randomID());
  ui.notifications.info?.(`Camp & Exploration: requested the board for ${connected.length} connected player${connected.length===1?"":"s"}.`);
  return connected.length;
}
function addLauncher(html) {
  const root=html instanceof HTMLElement ? html : html?.[0];
  if(!root || root.querySelector(".ce-launcher"))return;
  const button=document.createElement("button");
  button.type="button";button.className="ce-launcher";
  button.title="Open Camp & Exploration";
  button.innerHTML='<i class="fa-solid fa-campground"></i> Camp & Exploration';
  button.addEventListener("click",openBoard);
  const footer=root.querySelector(".chat-form, #chat-form, .chat-controls, .chat-input")||root;
  footer.insertAdjacentElement("beforebegin",button);
}

// Export pure role-rule helpers for regression tests and future maintenance.
export {CATALOG,roleSkillGroups,modeFor,pairedAdvantage,defaultPreview,skillBadges,eligible,effectiveLight,visibilityPenalty,skillRank};
