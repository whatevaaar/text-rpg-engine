// Minimal rules seam for the technical fixture; not a complete Cairn implementation.
export type RiskOutcome={roll:number;success:boolean;nextRng:number}
export interface RiskRules { risk(rng:number,attribute:number):RiskOutcome }
export const fixtureRules:RiskRules={
  risk(rng,attribute){
    let x=rng>>>0
    if(!x)x=1
    x^=x<<13;x^=x>>>17;x^=x<<5
    const nextRng=x>>>0
    const roll=1+Math.floor(nextRng/0x100000000*20)
    return {roll,success:roll===1||(roll!==20&&roll<=attribute),nextRng}
  }
}
