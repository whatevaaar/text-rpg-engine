export type Id = string
export type Verb = 'deduce' | 'sense' | 'ask' | 'stay' | 'guard' | 'distract' | 'inventory' | 'look' | 'examine' | 'move' | 'sneak' | 'take' | 'drop' | 'open' | 'close' | 'use' | 'light' | 'extinguish' | 'search' | 'read' | 'wait' | 'force' | 'dig' | 'talk' | 'persuade' | 'invite' | 'request' | 'give' | 'attack' | 'defend' | 'rest' | 'eat' | 'finish'
export type Intent = { verb: Verb; target?: Id; instrument?: Id; topic?:Id; evidence?:Id[] }
export type SceneVariant={text:string;when:{flag:Id}|{open:Id}|{absent:Id}|{following:Id}}
export type Location = { id: Id; name: string; aliases: string[]; lit: boolean; description?:string; sensory?:{listen?:string;smell?:string}; variants?:SceneVariant[]; warning?:string; safe?:boolean; gas?:boolean; vapor?:'flammable'; exits: { to: Id; door?: Id; direction?: string; tactile?:boolean; hiddenUntil?:Id }[] }
export type DialogueVariant={when:{flag:Id}|{giftAway:true};text:string;fact?:string}
export type DialogueTopic={id:Id;label:string;aliases:string[];text:string;fact?:string;variants?:DialogueVariant[];requiresFact?:string[]}
export type CompanionMind={trust:number;fear:number;knownRooms:Id[];warned:Id[];helped:boolean;refusals:number}
export type Npc = {
  hp:number; strength:number; dexterity:number; will:number; damage:number; armor?:number;
  behavior:'hostile'|'cautious'|'passive'; asleep?:boolean; alerted?:boolean; following?:boolean; defeated?:boolean;
  autonomous?:boolean; mind?:CompanionMind; waiting?:boolean; guarding?:boolean; distracted?:boolean; topics?:DialogueTopic[]; patrol?:Id[]; talk?:string; talkFacts?:string[]; talkVariants?:DialogueVariant[]; fact?:string; trustFlag?:Id; gift?:Id; refuse?:string;
}
export type Material='clay'|'stone'|'wood'|'metal'|'organic'
export type Entity = {
  id: Id; name: string; aliases: string[]; location: Id;
  material?:Material; worksOn?:Material[]; mass?:number; ambient?:boolean; sensory?:{listen?:string;smell?:string}; description?:string; inspectFact?:string; inspectVariants?:{flag:Id;text:string;fact?:string}[]; tactile?:boolean; tags?:string[]; weapon?:number; armor?:number; charges?:number; consumable?:boolean;
  portable?: boolean; forceable?:boolean; diggable?:boolean; container?: boolean; open?: boolean; locked?: boolean; key?: Id;
  light?: boolean; on?: boolean; hidden?: boolean; text?: string; reveal?: Id[];
  unlockFact?: string; trigger?: { delay: number; target: Id; field: 'open' | 'on'; value: boolean }; npc?:Npc;
}
export type Profile = {name: string; strength: number; dexterity: number; will: number; purpose?:Id}
export type DeathMode = 'permadeath'|'setback'
export type Vitals = {hp:number;maxHp:number;strength:number;scars:number}
export type Condition =
  | {kind:'flag';id:Id;value?:boolean}
  | {kind:'carried';id:Id}
  | {kind:'charges';id:Id}
  | {kind:'not-open';id:Id}
export type Effect =
  | {kind:'flag';id:Id;value:boolean}
  | {kind:'fact';fact:string}
  | {kind:'property';id:Id;field:'open'|'locked'|'on'|'hidden';value:boolean}
  | {kind:'transfer';id:Id;to:Id}
  | {kind:'charge';id:Id;amount:number}
  | {kind:'health';strength:number}
  | {kind:'delay';delay:number;effects:Effect[];message:string;visibleFrom?:Id[];hazardAt?:Id}
export type Interaction = {
  verb:Verb; target:Id; instrument?:Id; instrumentTag?:string; conditions?:Condition[];
  effects:Effect[]; message:string; time:number; loud?:boolean; blocked?:string; offer?:boolean; offerFact?:string;
}
export type EvidenceDefinition={id:Id;title:string;fact:string}
export type DeductionRule={id:Id;requires:Id[];conclusion:string}
export type Adventure = {
  intro:string; objective:string; evidenceLabels?:Record<string,string>; evidenceCatalog?:EvidenceDefinition[]; deductions?:DeductionRule[]; epilogue?:{lost:string;restored:string;unrestored:string}; inquiries?:{id:Id;question:string;after:string[];afterAny?:string[];resolvedBy?:string[];resolvedFlag?:Id}[]; purposes?:{id:Id;label:string;motivation:string;criterion?:{outcome?:'rescued'|'hasRelic';facts?:string[]};reflection?:{met:string;unmet:string}}[]; system:'cairn'; inventoryLimit:number; relic:Id; returnTo:Id;
  companion?:Id; restorationFlag?:Id; source:{title:string;author:string;url:string;license:string}; interactions:Interaction[];
}
export type Package = { id: Id; version: number; name: string; start: Id; locations: Record<Id, Location>; entities: Record<Id, Entity>; adventure?:Adventure }
export type Scheduled = { due: number; sequence: number; target: Id; field: 'open' | 'on'; value: boolean }
export type TimedEffect = {due:number;sequence:number;effects:Effect[];message:string;visibleFrom?:Id[];hazardAt?:Id}
export type Journey = {vitals:Vitals; flags:Record<Id,boolean>; pending:TimedEffect[]; ending:'playing'|'won'|'lost'; deathMode:DeathMode; setbacks:number}
export type FactSource={location:Id;subject?:string;kind:'observation'|'conversation'|'discovery'|'deduction'}
export type KnownPath={from:Id;to:Id;direction?:string}
export type GameEvent =
  | {type:'move'; from:Id; to:Id}
  | {type:'relocate'; id:Id; from:Id; to:Id}
  | {type:'property'; id:Id; field:'open'|'on'|'locked'|'hidden'; value:boolean}
  | {type:'fact'; fact:string; source?:FactSource}
  | {type:'observe'; paths:KnownPath[]}
  | {type:'time'; amount:number}
  | {type:'risk'; roll:number; threshold:number; nextRng:number; key:string}
  | {type:'schedule'; event:Scheduled}
  | {type:'scheduled-fired'; sequence:number}
  | {type:'roll'; die:number; value:number; nextRng:number}
  | {type:'vitals'; vitals:Vitals}
  | {type:'npc'; id:Id; patch:Partial<Npc>}
  | {type:'flag';id:Id;value:boolean}
  | {type:'charge';id:Id;amount:number}
  | {type:'schedule-effect';event:TimedEffect}
  | {type:'effect-fired';sequence:number}
  | {type:'ending';ending:'won'|'lost'}
  | {type:'setback'}
export type State = {
  campaignId: Id; campaignVersion: number; schemaVersion: 1; player: Profile; location: Id; visited: Id[];
  entities: Record<Id, Entity>; clock: number; knownFacts: string[]; queue: Scheduled[]; nextSequence: number; rngState:number; attempts:string[];
  journey?:Journey; paths?:KnownPath[]; factSources?:Record<string,FactSource>
}
export type Candidate = {id:Id; name:string; aliases:string[]; kind:'object'|'location'}
export type PlayerEntity = Pick<Entity,'material'|'worksOn'|'mass'|'ambient'|'name'|'portable'|'forceable'|'container'|'open'|'locked'|'light'|'on'|'location'|'diggable'|'weapon'|'armor'|'charges'|'consumable'|'tags'> & {readable:boolean;searchable:boolean;npc?:{behavior:Npc['behavior'];following:boolean;defeated:boolean;asleep:boolean;canRequest:boolean;trusted:boolean;waiting:boolean;guarding:boolean;distracted:boolean;condition:string;knownGift?:string;attitude?:string;topics:{id:Id;label:string;aliases:string[]}[]}}
export type Affordance = {intent:Intent;label:string;command:string;reason?:string;risky?:boolean}
export type PlayerView = {
  actions:Affordance[]; purpose?:{motivation:string;met:boolean}; inquiries?:{id:Id;question:string;resolved:boolean}[]; map:{nodes:{id:Id;name:string;visited:boolean}[];paths:KnownPath[]}; evidence:{id?:Id;title?:string;text:string;label?:string;source?:{location:string;subject?:string;kind:FactSource['kind']}}[];
  location: {id:Id; name:string; lit:boolean; description?:string; warning?:string; safe?:boolean}; clock:number; player:Profile; visible:Candidate[]; inventory:Candidate[];
  exits:Candidate[]; knownLocations:{id:Id;name:string}[]; knownFacts:string[]; entities: Record<Id,PlayerEntity>;
  adventure?:{objective:string;hasRelic:boolean;rescued:boolean;companionKnown:boolean;restored:boolean;canFinish:boolean;inventoryLimit:number;threatened:boolean;vitals:Vitals;ending:Journey['ending'];deathMode:DeathMode;setbacks:number}
}
export type Result = {accepted:boolean; state: State; events: GameEvent[]; messages: string[]; timeCost:number}
