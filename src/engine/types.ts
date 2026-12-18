export type Id = string
export type Verb = 'look' | 'examine' | 'move' | 'take' | 'drop' | 'open' | 'close' | 'use' | 'light' | 'extinguish' | 'search' | 'read' | 'wait' | 'force'
export type Intent = { verb: Verb; target?: Id; instrument?: Id }
export type Location = { id: Id; name: string; aliases: string[]; lit: boolean; exits: { to: Id; door?: Id; direction?: string }[] }
export type Entity = {
  id: Id; name: string; aliases: string[]; location: Id;
  portable?: boolean; forceable?:boolean; container?: boolean; open?: boolean; locked?: boolean; key?: Id;
  light?: boolean; on?: boolean; hidden?: boolean; text?: string; reveal?: Id[];
  unlockFact?: string; trigger?: { delay: number; target: Id; field: 'open' | 'on'; value: boolean };
}
export type Profile = {name: string; strength: number; dexterity: number; will: number}
export type Package = { id: Id; version: number; name: string; start: Id; locations: Record<Id, Location>; entities: Record<Id, Entity> }
export type Scheduled = { due: number; sequence: number; target: Id; field: 'open' | 'on'; value: boolean }
export type GameEvent =
  | {type:'move'; from:Id; to:Id}
  | {type:'relocate'; id:Id; from:Id; to:Id}
  | {type:'property'; id:Id; field:'open'|'on'|'locked'|'hidden'; value:boolean}
  | {type:'fact'; fact:string}
  | {type:'time'; amount:number}
  | {type:'risk'; roll:number; threshold:number; nextRng:number; key:string}
  | {type:'schedule'; event:Scheduled}
  | {type:'scheduled-fired'; sequence:number}
export type State = {
  campaignId: Id; campaignVersion: number; schemaVersion: 1; player: Profile; location: Id; visited: Id[];
  entities: Record<Id, Entity>; clock: number; knownFacts: string[]; queue: Scheduled[]; nextSequence: number; rngState:number; attempts:string[];
}
export type Candidate = {id:Id; name:string; aliases:string[]; kind:'object'|'location'}
export type PlayerView = {
  location: {id:Id; name:string; lit:boolean}; clock:number; player:Profile; visible:Candidate[]; inventory:Candidate[];
  exits:Candidate[]; knownLocations:{id:Id;name:string}[]; knownFacts:string[];
  entities: Record<Id, Pick<Entity,'name'|'portable'|'forceable'|'container'|'open'|'locked'|'light'|'on'|'text'|'location'>>;
}
export type Result = {accepted:boolean; state: State; events: GameEvent[]; messages: string[]; timeCost:number}
