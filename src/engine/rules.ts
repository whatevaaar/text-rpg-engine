// Pure seeded random and Cairn-inspired rules. No UI or campaign coupling.
export type RiskOutcome={roll:number;success:boolean;nextRng:number}
export interface RiskRules { risk(rng:number,attribute:number):RiskOutcome }
export function rollDie(rng:number,die:number):{value:number;nextRng:number}{
  let x=(rng>>>0)||1
  x^=x<<13;x^=x>>>17;x^=x<<5
  const nextRng=x>>>0
  return {value:1+Math.floor(nextRng/0x100000000*die),nextRng}
}
export const fixtureRules:RiskRules={
  risk(rng,attribute){
    const {value:roll,nextRng}=rollDie(rng,20)
    return {roll,success:roll===1||(roll!==20&&roll<=attribute),nextRng}
  }
}
export const cairnRules=fixtureRules
export function damage(hp:number,strength:number,raw:number,armor=0){
  const impact=Math.max(0,raw-armor),remaining=hp-impact
  const nextStrength=Math.max(0,strength+Math.min(0,remaining))
  return {hp:Math.max(0,remaining),strength:nextStrength,critical:remaining<0,scar:hp>0&&remaining===0&&impact>0,defeated:nextStrength===0,blocked:impact===0}
}
