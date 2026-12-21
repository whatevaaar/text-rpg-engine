import type {Effect,Interaction,Package} from '../engine/types'

// Adaptation of the licensed tabletop scenario. See NOTICE.md.
// Condensed zones are an independent digital arrangement; no original map or artwork.
const flood:Effect[]=[
  {kind:'property',id:'presa',field:'open',value:true},
  {kind:'delay',delay:2,effects:[{kind:'flag',id:'agua-restaurada',value:true}],message:'El agua vuelve al atrio y a las raíces del árbol.',visibleFrom:['atrio','guarida','nido'],hazardAt:'guarida'}
]
const interactions:Interaction[]=[
  {verb:'search',target:'hongo',conditions:[{kind:'flag',id:'atajo',value:false}],effects:[{kind:'flag',id:'atajo',value:true},{kind:'fact',fact:'Los hongos ocultan un paso.'}],message:'Apartas los hongos y descubres un paso estrecho.',time:1,blocked:'El paso ya está descubierto.'},
  {verb:'dig',target:'presa',instrumentTag:'dig',conditions:[{kind:'not-open',id:'presa'}],effects:flood,message:'La presa cede. El agua acumulada empieza a abrirse paso. Sal de la guarida.',time:2,loud:true,blocked:'Necesitas una herramienta de excavación y una presa intacta.'},
  {verb:'use',target:'presa',instrument:'reliquia',offer:true,offerFact:'La reliquia puede alterar la presa de barro.',conditions:[{kind:'not-open',id:'presa'},{kind:'charges',id:'reliquia'}],effects:[{kind:'charge',id:'reliquia',amount:-1},...flood],message:'La reliquia separa el barro. La presa comienza a ceder.',time:1,loud:true,blocked:'La presa ya cedió o la reliquia no tiene cargas.'},
  {verb:'eat',target:'fruta',conditions:[{kind:'carried',id:'fruta'}],effects:[{kind:'transfer',id:'fruta',to:'@consumed'},{kind:'health',strength:1}],message:'La fruta fresca restaura parte de tu fuerza.',time:1,blocked:'Debes llevar la fruta contigo.'},
  {verb:'give',target:'olms',instrument:'fruta',conditions:[{kind:'carried',id:'fruta'}],effects:[{kind:'transfer',id:'fruta',to:'@consumed'},{kind:'fact',fact:'Los olms se alimentan de la fruta del árbol.'}],message:'Los olms aceptan la fruta.',time:1,blocked:'No tienes una fruta fresca para ofrecerles.'}
]
export const bloodOlms:Package={
  id:'cairn-blood-olms-slice',version:1,name:'Rise of the Blood Olms',start:'campamento',
  adventure:{
    intro:'La Orden de los Nueve busca a una expedición desaparecida en las cuevas del río Silversilk. Debes recuperar una reliquia capaz de moldear el barro y auxiliar a los supervivientes.',
    evidenceCatalog:[
      {id:'mantas',title:'Las cuatro mantas',fact:'La expedición tenía cuatro miembros.'},
      {id:'cuerpos',title:'Los dos cuerpos',fact:'Faraj y Oren no sobrevivieron.'},
      {id:'geteli',title:'El testimonio sobre Geteli',fact:'Geteli se volvió contra Jhel-Fries.'},
      {id:'testimonio-agua',title:'El testimonio de Rusal',fact:'El agua debe llegar a las raíces del árbol para recuperar el equilibrio.'},
      {id:'raices',title:'Las raíces del árbol',fact:'El árbol depende del suministro de agua interrumpido.'},
      {id:'reliquia',title:'La reliquia de Jhel',fact:'Jhel-Fries conserva la reliquia.'},
      {id:'pergamino',title:'El pergamino',fact:'La reliquia puede alterar la presa de barro.'},
      {id:'gusanos',title:'Los vestigios de gusanos',fact:'Los gusanos son herbívoros; sus restos muestran mordeduras.'},
      {id:'transformacion',title:'La transformación de los olms',fact:'La carne de gusano está vinculada a la transformación de los olms.'}
    ],
    deductions:[
      {id:'expedicion',requires:['cuerpos','geteli'],conclusion:'Dos miembros murieron y Geteli se volvió contra Jhel-Fries. Falta esclarecer cómo se relacionan los hechos.'},
      {id:'agua',requires:['testimonio-agua','raices'],conclusion:'Devolver agua a las raíces puede recuperar el refugio de los murciélagos.'},
      {id:'barro',requires:['reliquia','pergamino'],conclusion:'La reliquia con la que Jhel se protegió permite modificar el barro de la presa.'}
    ],
    evidenceLabels:{'Jhel-Fries conserva la reliquia.':'Jhel-Fries tenía la reliquia cuando hablaron.'},
    objective:'Recupera la reliquia y vuelve al campamento.',
    purposes:[{id:'rescue',label:'Encontrar a los desaparecidos',motivation:'Tu prioridad es saber qué ocurrió con la expedición y sacar a quienes sigan vivos.'},{id:'relic',label:'Recuperar la reliquia',motivation:'Has venido por la reliquia de barro que busca la Orden de los Nueve.'},{id:'investigate',label:'Comprender las cuevas',motivation:'Quieres entender qué ocurrió bajo el río Silversilk.'}],
    epilogue:{lost:'La expedición termina aquí. La Orden no recibirá la reliquia de tus manos.',restored:'El agua vuelve a alimentar las raíces del árbol.',unrestored:'El suministro de agua sigue interrumpido.'},
    inquiries:[
      {id:'missing',question:'¿Qué les ocurrió a los cuatro expedicionarios?',after:['La expedición tenía cuatro miembros.'],resolvedBy:['Faraj y Oren no sobrevivieron.','Geteli se volvió contra Jhel-Fries.']},
      {id:'water',question:'¿Cómo devolver agua a las raíces?',after:['El árbol depende del suministro de agua interrumpido.'],resolvedFlag:'agua-restaurada'},
      {id:'worms',question:'¿Qué relación tienen los gusanos con lo ocurrido?',after:['Los gusanos son herbívoros; sus restos muestran mordeduras.'],resolvedBy:['La carne de gusano está vinculada a la transformación de los olms.']},
      {id:'relic',question:'¿Qué pudo hacer Jhel-Fries con la reliquia?',after:['Jhel-Fries conserva la reliquia.'],resolvedBy:['La reliquia puede alterar la presa de barro.']}
    ],
    system:'cairn',inventoryLimit:10,relic:'reliquia',returnTo:'campamento',companion:'jhel',restorationFlag:'agua-restaurada',
    source:{title:'CAS-2: Rise of the Blood Olms',author:'Yochai Gal',url:'https://cairnrpg.com/adventures/first-party/cas-2/',license:'CC BY-SA 4.0'},
    interactions
  },
  locations:{
    campamento:{id:'campamento',name:'Campamento',aliases:['campamento','exterior'],lit:true,safe:true,description:'Dos cajas junto a un fuego apagado, mantas húmedas y un túnel con escalera. Las huellas se dirigen hacia la cueva.',exits:[{to:'boca',direction:'este'},{to:'escalera',direction:'abajo'}]},
    boca:{id:'boca',name:'Boca azul',aliases:['boca','entrada','cueva'],lit:true,description:'Musgo azul, barro y restos de vegetación del río. Se oye un siseo.',sensory:{listen:'Oyes el siseo que viene de la galería.',smell:'El olfato no te permite identificar el peligro; la llama azul y el siseo son indicios más útiles.'},warning:'Una llama cerca de la entrada parpadea azul. Puede haber gas inflamable.',exits:[{to:'campamento',direction:'oeste'},{to:'colmena',direction:'norte',tactile:true},{to:'pozo',direction:'este'}]},
    colmena:{id:'colmena',name:'Galería del gas',aliases:['galeria','galeria del gas','colmena','gas'],lit:false,gas:true,vapor:'flammable',description:'Restos de gusanos y una fisura en el suelo.',sensory:{listen:'El siseo persiste en la oscuridad.',smell:'No consigues identificar el gas por el olfato.'},warning:'El siseo continúa. Mantén apagadas las llamas. Puedes tantear los dos pasos.',exits:[{to:'boca',direction:'sur',tactile:true},{to:'cornisa',direction:'norte',tactile:true}]},
    cornisa:{id:'cornisa',name:'Cornisa',aliases:['cornisa','desfiladero'],lit:false,description:'Rocas desplazadas y una estalactita rota. Hay indicios de una emboscada.',exits:[{to:'colmena',direction:'sur'},{to:'atrio',direction:'este'}]},
    escalera:{id:'escalera',name:'Sala de la escalera',aliases:['escalera','sala de la escalera','tunel'],lit:false,description:'Una escalera de cuerda, barro, una caja de hierro y huellas blancas.',exits:[{to:'campamento',direction:'arriba'},{to:'murcielagos',direction:'este'}]},
    murcielagos:{id:'murcielagos',name:'Cámara de murciélagos',aliases:['murcielagos','camara','camara de murcielagos'],lit:false,description:'Murciélagos en el techo. Guano y hongos blancos.',exits:[{to:'escalera',direction:'oeste'},{to:'atrio',direction:'este'},{to:'pozo',direction:'norte',hiddenUntil:'atajo'}]},
    pozo:{id:'pozo',name:'Pozo abandonado',aliases:['pozo','pozo abandonado'],lit:false,description:'Una losa de piedra cubre parte del pozo seco. Entre los restos antiguos está Rusal, el espíritu del río y las cuevas.',exits:[{to:'boca',direction:'oeste'},{to:'murcielagos',direction:'sur',hiddenUntil:'atajo'}]},
    atrio:{id:'atrio',name:'Atrio',aliases:['atrio','arbol'],lit:false,description:'Las raíces de un árbol invertido cuelgan sobre un charco. Cerca yacen dos expedicionarios.',variants:[{when:{flag:'agua-restaurada'},text:'El agua vuelve a las raíces del árbol invertido. Cerca yacen dos expedicionarios.'}],exits:[{to:'murcielagos',direction:'oeste'},{to:'cornisa',direction:'sur'},{to:'nido',direction:'norte'},{to:'refugio',door:'muro',direction:'este'},{to:'guarida',direction:'abajo'}]},
    nido:{id:'nido',name:'Nido de olms',aliases:['nido','olms'],lit:false,description:'Un grupo de olms debilitados. Pigmentos de varios colores cubren el barro.',exits:[{to:'atrio',direction:'sur'}]},
    refugio:{id:'refugio',name:'Refugio',aliases:['refugio'],lit:false,safe:true,description:'En la cámara de barro se oculta una exploradora, Jhel-Fries. Lleva una pala.',variants:[{when:{absent:'jhel'},text:'La cámara de barro está desocupada.'},{when:{following:'jhel'},text:'La cámara de barro donde se refugiaba Jhel-Fries.'}],exits:[{to:'atrio',door:'muro',direction:'oeste'}]},
    guarida:{id:'guarida',name:'Guarida',aliases:['guarida','presa'],lit:false,description:'Restos de animales y una presa de barro que retiene el agua.',variants:[{when:{flag:'agua-restaurada'},text:'El agua vuelve a correr por la presa abierta.'},{when:{open:'presa'},text:'La presa de barro ha cedido. El agua empieza a abrirse paso.'}],exits:[{to:'atrio',direction:'arriba'}]}
  },
  entities:{
    fuego:{id:'fuego',name:'Fuego apagado',aliases:['fuego','fogata','hoguera'],location:'campamento',ambient:true,description:'El fuego está apagado.'},
    musgo:{id:'musgo',name:'Musgo azul',aliases:['musgo'],location:'boca',ambient:true,description:'Musgo azul entre el barro y la vegetación del río.'},
    murcielagos_techo:{id:'murcielagos_techo',name:'Murciélagos',aliases:['murcielagos'],location:'murcielagos',ambient:true,sensory:{listen:'Oyes a los murciélagos en el techo.'},description:'Murciélagos en el techo.'},
    guano:{id:'guano',name:'Guano',aliases:['guano'],location:'murcielagos',ambient:true,description:'Guano bajo los murciélagos.'},
    losa:{id:'losa',name:'Losa de piedra',aliases:['losa'],location:'pozo',ambient:true,description:'La losa cubre parte del pozo seco.'},
    antorcha:{id:'antorcha',name:'Antorcha',aliases:['antorcha','luz'],location:'@player',portable:true,light:true,on:false},
    daga:{id:'daga',name:'Daga',aliases:['daga','cuchillo','arma'],location:'@player',portable:true,weapon:6},
    jubon:{id:'jubon',name:'Jubón protector',aliases:['jubon','armadura','proteccion'],location:'@player',portable:true,armor:1},
    herramientas:{id:'herramientas',name:'Caja de herramientas',aliases:['caja','caja de herramientas','herramientas'],location:'campamento',container:true,open:true,reveal:['pico']},
    pico:{id:'pico',name:'Pico',aliases:['pico','piqueta','herramienta'],location:'herramientas',portable:true,hidden:true,tags:['dig'],worksOn:['clay','stone'],mass:2,weapon:6},
    frutas:{id:'frutas',name:'Caja de fruta',aliases:['caja','caja de fruta'],location:'campamento',container:true,open:true,description:'Casi toda la fruta está podrida.',reveal:['fruta']},
    fruta:{id:'fruta',name:'Fruta fresca',aliases:['fruta','fruta fresca'],location:'frutas',portable:true,hidden:true,consumable:true,description:'Un fruto del árbol ermitaño rojo.'},
    mantas:{id:'mantas',name:'Mantas',aliases:['mantas','huellas','camas'],location:'campamento',description:'Cuatro mantas húmedas. Las huellas se dirigen hacia la entrada.',inspectFact:'La expedición tenía cuatro miembros.'},
    hierro:{id:'hierro',name:'Caja de hierro',aliases:['caja','caja de hierro'],location:'escalera',container:true,open:false},
    raciones:{id:'raciones',name:'Raciones secas',aliases:['raciones','comida'],location:'hierro',portable:true,consumable:true},
    hongo:{id:'hongo',name:'Hongos blancos',aliases:['hongos','hongo'],location:'murcielagos',description:'El crecimiento de hongos es flexible y denso; puede apartarse.'},
    rusal:{id:'rusal',name:'Rusal',aliases:['rusal','espiritu'],location:'pozo',description:'Un espíritu del río y de las cuevas.',npc:{hp:5,strength:14,dexterity:10,will:15,damage:6,behavior:'passive',talk:'Rusal explica que los murciélagos abandonaron el árbol cuando se interrumpió el agua. Quiere que vuelvan a su antiguo refugio.',talkVariants:[{when:{flag:'agua-restaurada'},text:'Rusal reconoce que el agua ha vuelto a las raíces. Los murciélagos tienen de nuevo su antiguo refugio.',fact:'El agua vuelve a las raíces.'}],fact:'El agua debe llegar a las raíces del árbol para recuperar el equilibrio.',trustFlag:'rusal-contacto',topics:[{id:'agua',label:'el agua',aliases:['agua','el agua','raices'],text:'El agua debe llegar a las raíces del árbol para recuperar el equilibrio.',variants:[{when:{flag:'agua-restaurada'},text:'Rusal confirma que el agua vuelve a llegar al árbol.',fact:'El agua vuelve a las raíces.'}],fact:'El agua debe llegar a las raíces del árbol para recuperar el equilibrio.'},{id:'murcielagos',label:'los murciélagos',aliases:['murcielagos','los murcielagos'],text:'Los murciélagos abandonaron el árbol cuando se interrumpió el agua.',variants:[{when:{flag:'agua-restaurada'},text:'Rusal señala que el árbol tiene agua otra vez; los murciélagos pueden regresar.'}]}]}},
    vestigios:{id:'vestigios',name:'Vestigios de gusanos',aliases:['vestigios','gusanos','restos'],location:'colmena',tactile:true,description:'Restos de gusanos tubulares.',inspectFact:'Los gusanos son herbívoros; sus restos muestran mordeduras.'},
    geteli:{id:'geteli',name:'Geteli',aliases:['geteli','lector','erudito'],location:'cornisa',description:'El responsable de la expedición lleva un pitón afilado.',npc:{hp:6,strength:11,dexterity:15,will:17,damage:6,behavior:'hostile',gift:'pergamino'}},
    pergamino:{id:'pergamino',name:'Pergamino',aliases:['pergamino','papel','documento'],location:'geteli',portable:true,text:'La piedra permite separar el barro y conserva tres cargas cuando está recargada.',unlockFact:'La reliquia puede alterar la presa de barro.'},
    arbol:{id:'arbol',name:'Árbol ermitaño rojo',aliases:['arbol','raices','ermitaño rojo'],location:'atrio',description:'Las raíces están casi fuera del agua.',inspectVariants:[{flag:'agua-restaurada',text:'El agua vuelve a cubrir las raíces del árbol.',fact:'El agua vuelve a las raíces.'}],inspectFact:'El árbol depende del suministro de agua interrumpido.'},
    cuerpos:{id:'cuerpos',name:'Cuerpos de la expedición',aliases:['cuerpos','expedicionarios','faraj','oren'],location:'atrio',description:'Faraj y Oren yacen junto al árbol. Ambos muestran heridas de criatura.',inspectFact:'Faraj y Oren no sobrevivieron.',reveal:['pala','cuchillo']},
    pala:{id:'pala',name:'Pala',aliases:['pala','herramienta'],location:'atrio',portable:true,hidden:true,tags:['dig'],worksOn:['clay','stone'],mass:2,weapon:6},
    cuchillo:{id:'cuchillo',name:'Cuchillo de Oren',aliases:['cuchillo de oren','cuchillo'],location:'atrio',portable:true,hidden:true,weapon:6},
    pinturas:{id:'pinturas',name:'Pinturas en el barro',aliases:['pinturas','dibujos','mural'],location:'nido',description:'Las figuras muestran olms, un árbol y un individuo expulsado después de comer un gusano.',inspectFact:'La carne de gusano está vinculada a la transformación de los olms.'},
    olms:{id:'olms',name:'Olms',aliases:['olms','criaturas','olm'],location:'nido',description:'Criaturas ciegas, débiles y no agresivas.',npc:{hp:2,strength:8,dexterity:6,will:12,damage:8,behavior:'passive'}},
    muro:{id:'muro',name:'Muro de barro',aliases:['muro','barro','bloqueo'],location:'atrio',open:false,locked:true,diggable:true,material:'clay',description:'Barro compactado; unas huellas terminan frente a él.'},
    jhel:{id:'jhel',name:'Jhel-Fries',aliases:['jhel','jhel-fries','exploradora'],location:'refugio',description:'La guía local de la expedición, armada con una pala.',npc:{hp:2,strength:8,dexterity:14,will:11,damage:6,behavior:'cautious',autonomous:true,trustFlag:'jhel-contacto',gift:'reliquia',talk:'Jhel-Fries confirma que una criatura atacó al grupo. Geteli comió carne de gusano y se volvió contra ella. Usó la reliquia para esconderse tras el muro.',talkVariants:[{when:{giftAway:true},text:'Jhel-Fries recuerda el ataque y cómo se refugió tras el muro con la reliquia que ya no lleva.'}],fact:'Jhel-Fries conserva la reliquia.',refuse:'Jhel-Fries no acepta seguirte mientras no confíe en ti o haya peligro.',topics:[{id:'estado',label:'su estado',aliases:['como estas','estas herida','te encuentras bien','estas bien','heridas'],text:'Jhel-Fries sigue en pie.'},{id:'ocurrido',label:'lo ocurrido',aliases:['lo ocurrido','que paso','que ocurrio','que sucedio','que paso con los otros','que les paso a los demas','que ocurrio con los desaparecidos','la expedicion','expedicion'],text:'Una criatura atacó al grupo. Geteli comió carne de gusano y se volvió contra ella.',fact:'Geteli se volvió contra Jhel-Fries.'},{id:'contraste',label:'los dos cuerpos',aliases:['los dos cuerpos','faraj y oren','los cuerpos'],requiresFact:['Dos miembros murieron y Geteli se volvió contra Jhel-Fries. Falta esclarecer cómo se relacionan los hechos.'],text:'Jhel-Fries recuerda el ataque de la criatura y cómo Geteli se volvió contra ella.'},{id:'reliquia',label:'la reliquia',aliases:['reliquia','la reliquia','piedra'],text:'Utilizó la reliquia para esconderse tras el muro.',variants:[{when:{giftAway:true},text:'Jhel-Fries ya no guarda la reliquia con la que se protegió tras el muro.'}],fact:'Jhel-Fries conserva la reliquia.'}]}},
    reliquia:{id:'reliquia',name:'Reliquia del barro',aliases:['reliquia','piedra','tamiz de barro','mud sieve'],location:'jhel',portable:true,charges:3,description:'Una piedra en forma de media luna que permite moldear el barro.'},
    presa:{id:'presa',name:'Presa de barro',aliases:['presa','dique','barro'],location:'guarida',open:false,diggable:true,material:'clay',description:'El agua se filtra por una grieta en el barro compactado. La presión se acumula al otro lado.'},
    bloodolm:{id:'bloodolm',name:'Olm de sangre',aliases:['olm de sangre','olm','criatura','blood olm'],location:'guarida',description:'Una criatura ciega que rastrea el calor.',npc:{hp:8,strength:14,dexterity:11,will:4,damage:8,behavior:'hostile',asleep:true,patrol:['guarida','atrio']}}
  }
}
