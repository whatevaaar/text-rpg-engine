import type {Profile} from './types'
export type Attribute='strength'|'dexterity'|'will'
export type Focus=Attribute|'balanced'
export const attributes=[['strength','Fuerza'],['dexterity','Destreza'],['will','Voluntad']] as const
export function guidedProfile(name:string,primary:Focus,secondary:Focus):Profile{
  const profile:Profile={name,strength:10,dexterity:10,will:10}
  if(primary==='balanced')return profile
  for(const [key] of attributes)profile[key]=8
  profile[primary]=14
  if(secondary!=='balanced'&&secondary!==primary){
    const weakness=attributes.find(([key])=>key!==primary&&key!==secondary)![0]
    profile[primary]=13;profile[secondary]=11;profile[weakness]=6
  }
  return profile
}
export function validProfile(p:Profile):boolean{
  return !!p.name.trim()&&p.name.length<=50&&attributes.every(([key])=>Number.isInteger(p[key])&&p[key]>=3&&p[key]<=18)&&attributes.reduce((sum,[key])=>sum+p[key],0)===30
}
