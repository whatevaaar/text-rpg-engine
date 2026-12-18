import type {Package} from '../engine/types'
// Fixture abstracto de pruebas: no contiene historia, diálogo ni material de una aventura publicada.
export const fixture:Package={
  id:'fixture-laboratorio',version:1,name:'Laboratorio de interacción',start:'sala-a',
  locations:{
    'sala-a':{id:'sala-a',name:'Sala A',aliases:['a','entrada'],lit:true,exits:[{to:'sala-b',direction:'norte'}]},
    'sala-b':{id:'sala-b',name:'Sala B',aliases:['b','pasillo'],lit:false,exits:[{to:'sala-a',direction:'sur'},{to:'sala-c',door:'puerta',direction:'este'}]},
    'sala-c':{id:'sala-c',name:'Sala C',aliases:['c','archivo'],lit:true,exits:[{to:'sala-b',door:'puerta',direction:'oeste'}]}
  },
  entities:{
    'lampara':{id:'lampara',name:'Lámpara',aliases:['lampara','luz'],location:'sala-a',portable:true,light:true,on:false},
    'caja-roja':{id:'caja-roja',name:'Caja roja',aliases:['caja','caja roja','contenedor rojo'],location:'sala-a',container:true,open:false,reveal:['llave']},
    'caja-azul':{id:'caja-azul',name:'Caja azul',aliases:['caja','caja azul','contenedor azul'],location:'sala-a',container:true,open:false},
    'llave':{id:'llave',name:'Llave',aliases:['llave','llave metalica'],location:'caja-roja',portable:true,hidden:true},
    'puerta':{id:'puerta',name:'Puerta',aliases:['puerta','acceso'],location:'sala-b',forceable:true,open:false,locked:true,key:'llave'},
    'cuerda':{id:'cuerda',name:'Cuerda',aliases:['cuerda','soga'],location:'caja-azul',portable:true},
    'registro':{id:'registro',name:'Registro',aliases:['registro','documento','papel'],location:'sala-c',portable:true,text:'Registro técnico: circuito verificado.',unlockFact:'Circuito verificado.'},
    'panel':{id:'panel',name:'Panel',aliases:['panel','interruptor'],location:'sala-c',open:false,trigger:{delay:2,target:'puerta',field:'open',value:false}}
  }
}
