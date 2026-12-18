import {describe,it,expect} from 'vitest'
import {parse} from '../src/parser/spanish'
import {createState,step,view} from '../src/engine/engine'
import {fixture} from '../src/content/fixture'
import type {Intent,Verb} from '../src/engine/types'
const initial=createState(fixture,{name:'T',strength:10,dexterity:10,will:10})
const v=view(fixture,initial)
const cases:{input:string;intent:Intent}[]=[]
const forms:Record<string,{verb:Verb;target:string;aliases:string[]}>={
 lookLamp:{verb:'examine',target:'lampara',aliases:['examinar','examina','mirar','mira','observar','observa','inspeccionar','inspecciona','revisar','revisa']},
 takeLamp:{verb:'take',target:'lampara',aliases:['tomar','toma','coger','coge','agarrar','agarra','recoger','recoge','levantar','levanta']},
 lightLamp:{verb:'light',target:'lampara',aliases:['prender','prende','encender','enciende']},
 offLamp:{verb:'extinguish',target:'lampara',aliases:['apagar','apaga']}
}
for(const {verb,target,aliases} of Object.values(forms))for(const a of aliases)for(const n of ['la lámpara','LAMPARA','la luz'])cases.push({input:a+' '+n,intent:{verb,target}})
for(const input of ['norte','ir a Sala B','ve al pasillo','camina a b','entra en la sala b'])cases.push({input,intent:{verb:'move',target:'sala-b'}})
for(const input of ['mirar','MIRA','observar','¡Ver!'])cases.push({input,intent:{verb:'look'}})
for(const input of ['espera','esperar','pasar turno'])cases.push({input,intent:{verb:'wait'}})
for(const input of ['abre caja roja','ABRIR LA CAJA ROJA.'])cases.push({input,intent:{verb:'open',target:'caja-roja'}})
for(const input of ['busca en caja roja','registra el contenedor rojo'])cases.push({input,intent:{verb:'search',target:'caja-roja'}})
describe('Spanish corpus',()=>{
 it.each(cases)('parses $input',({input,intent})=>expect(parse(input,v)).toEqual({kind:'intent',intent}))
 it.each(['abre caja','toma caja','mira la caja'])('asks clarification for %s',(input)=>{
   const r=parse(input,v);expect(r.kind).toBe('clarify');if(r.kind==='clarify'){expect(r.candidates.map(c=>c.id)).toEqual(['caja-roja','caja-azul']);expect(r.commands.every(c=>parse(c,v).kind==='intent')).toBe(true)}
 })
 it.each(['','hola','toma llave','ve a sala c','toma lampara y abre caja roja','mira; espera','toma lampara, suelta cuerda','abrir','toma puerta','usa lampara en caja','abrir caja roja con llave','tomar x','abre caja roja con la nada'])('does not execute %s',(input)=>expect(parse(input,v).kind).not.toBe('intent'))
 it('resolves enclitic only with explicit accessible reference',()=>{
   expect(parse('tómala',v,'lampara')).toEqual({kind:'intent',intent:{verb:'take',target:'lampara'}})
   expect(parse('tómala',v,'llave').kind).toBe('error')
   expect(parse('tómala',v).kind).toBe('error')
 })
 it('parity between typed and contextual action and two-object syntax',()=>{
   let s=initial
   for(const intent of [{verb:'take',target:'lampara'},{verb:'light',target:'lampara'},{verb:'open',target:'caja-roja'},{verb:'search',target:'caja-roja'},{verb:'take',target:'llave'},{verb:'move',target:'sala-b'}] as Intent[])s=step(fixture,s,intent).state
   const parsed=parse('abre la puerta con la llave',view(fixture,s))
   expect(parsed).toEqual({kind:'intent',intent:{verb:'open',target:'puerta',instrument:'llave'}})
   if(parsed.kind==='intent')expect(step(fixture,s,parsed.intent)).toEqual(step(fixture,s,{verb:'open',target:'puerta',instrument:'llave'}))
   expect(parse('usa llave en puerta',view(fixture,s))).toEqual({kind:'intent',intent:{verb:'use',target:'puerta',instrument:'llave'}})
 })
})
