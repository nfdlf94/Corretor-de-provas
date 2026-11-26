/* banco.js — banco de questões (v115).

   Guarda as questões revisadas do professor num banco do próprio aparelho
   (IndexedDB "dbm_banco"), SEPARADO do estado das provas: nada aqui mexe
   no que já existe, e apagar o ano letivo não apaga o banco.

   Cada questão carrega as etiquetas das matrizes. O SAEPE usa o código do
   descritor (D19); o ENEM usa a habilidade (H19) e a área é a do componente
   (MAT = Matemática, LP = Linguagens). Os códigos SAEB NUNCA entram aqui:
   a conversão para SAEPE é feita antes de a questão chegar ao pacote.

   v119 — o banco é GERAL: cada questão tem disciplina (texto livre), etapa (EF Fundamental |
   EM Médio) e, no Médio, a habilidade da matriz ENEM da área da disciplina (enem.js). No
   Fundamental basta o assunto. Questões antigas (só `comp` MAT/LP, sem disc/etapa) são lidas
   como Matemática/Língua Portuguesa do Médio, SEM reescrever nada no banco.

   Este arquivo não depende do resto do app: só funções puras, o acesso ao
   IndexedDB e os textos oficiais da matriz do ENEM (INEP). */
(function(raiz){
"use strict";

const PADROES=["Elementar I","Elementar II","Básico","Desejável"];
const rankNivel=n=>{ const i=PADROES.indexOf(n); return i<0?-1:i; };

/* Matriz de Referência ENEM — habilidades (INEP). Linguagens = "LP". */
const ENEM_HAB={
 "LP": {
  "H1": "Identificar as diferentes linguagens e seus recursos expressivos como elementos de caracterização dos sistemas de comunicação.",
  "H2": "Recorrer aos conhecimentos sobre as linguagens dos sistemas de comunicação e informação para resolver problemas sociais.",
  "H3": "Relacionar informações geradas nos sistemas de comunicação e informação, considerando a função social desses sistemas.",
  "H4": "Reconhecer posições críticas aos usos sociais que são feitos das linguagens e dos sistemas de comunicação e informação.",
  "H5": "Associar vocábulos e expressões de um texto em LEM ao seu tema.",
  "H6": "Utilizar os conhecimentos da LEM e de seus mecanismos como meio de ampliar as possibilidades de acesso a informações, tecnologias e culturas.",
  "H7": "Relacionar um texto em LEM, as estruturas linguísticas, sua função e seu uso social.",
  "H8": "Reconhecer a importância da produção cultural em LEM como representação da diversidade cultural e linguística.",
  "H9": "Reconhecer as manifestações corporais de movimento como originárias de necessidades cotidianas de um grupo social.",
  "H10": "Reconhecer a necessidade de transformação de hábitos corporais em função das necessidades cinestésicas.",
  "H11": "Reconhecer a linguagem corporal como meio de interação social, considerando os limites de desempenho e as alternativas de adaptação para diferentes indivíduos.",
  "H12": "Reconhecer diferentes funções da arte, do trabalho da produção dos artistas em seus meios culturais.",
  "H13": "Analisar as diversas produções artísticas como meio de explicar diferentes culturas, padrões de beleza e preconceitos.",
  "H14": "Reconhecer o valor da diversidade artística e das inter-relações de elementos que se apresentam nas manifestações de vários grupos sociais e étnicos.",
  "H15": "Estabelecer relações entre o texto literário e o momento de sua produção, situando aspectos do contexto histórico, social e político.",
  "H16": "Relacionar informações sobre concepções artísticas e procedimentos de construção do texto literário.",
  "H17": "Reconhecer a presença de valores sociais e humanos atualizáveis e permanentes no patrimônio literário nacional.",
  "H18": "Identificar os elementos que concorrem para a progressão temática e para a organização e estruturação de textos de diferentes gêneros e tipos.",
  "H19": "Analisar a função da linguagem predominante nos textos em situações específicas de interlocução.",
  "H20": "Reconhecer a importância do patrimônio linguístico para a preservação da memória e da identidade nacional.",
  "H21": "Reconhecer em textos de diferentes gêneros, recursos verbais e não-verbais utilizados com a finalidade de criar e mudar comportamentos e hábitos.",
  "H22": "Relacionar, em diferentes textos, opiniões, temas, assuntos e recursos linguísticos.",
  "H23": "Inferir em um texto quais são os objetivos de seu produtor e quem é seu público alvo, pela análise dos procedimentos argumentativos utilizados.",
  "H24": "Reconhecer no texto estratégias argumentativas empregadas para o convencimento do público, tais como a intimidação, sedução, comoção, chantagem, entre outras.",
  "H25": "Identificar, em textos de diferentes gêneros, as marcas linguísticas que singularizam as variedades linguísticas sociais, regionais e de registro.",
  "H26": "Relacionar as variedades linguísticas a situações específicas de uso social.",
  "H27": "Reconhecer os usos da norma padrão da língua portuguesa nas diferentes situações de comunicação.",
  "H28": "Reconhecer a função e o impacto social das diferentes tecnologias da comunicação e informação.",
  "H29": "Identificar pela análise de suas linguagens, as tecnologias da comunicação e informação.",
  "H30": "Relacionar as tecnologias de comunicação e informação ao desenvolvimento das sociedades e ao conhecimento que elas produzem."
 },
 "MAT": {
  "H1": "Reconhecer, no contexto social, diferentes significados e representações dos números e operações - naturais, inteiros, racionais ou reais.",
  "H2": "Identificar padrões numéricos ou princípios de contagem.",
  "H3": "Resolver situação-problema envolvendo conhecimentos numéricos.",
  "H4": "Avaliar a razoabilidade de um resultado numérico na construção de argumentos sobre afirmações quantitativas.",
  "H5": "Avaliar propostas de intervenção na realidade utilizando conhecimentos numéricos.",
  "H6": "Interpretar a localização e a movimentação de pessoas/objetos no espaço tridimensional e sua representação no espaço bidimensional.",
  "H7": "Identificar características de figuras planas ou espaciais.",
  "H8": "Resolver situação-problema que envolva conhecimentos geométricos de espaço e forma.",
  "H9": "Utilizar conhecimentos geométricos de espaço e forma na seleção de argumentos propostos como solução de problemas do cotidiano.",
  "H10": "Identificar relações entre grandezas e unidades de medida.",
  "H11": "Utilizar a noção de escalas na leitura de representação de situação do cotidiano.",
  "H12": "Resolver situação-problema que envolva medidas de grandezas.",
  "H13": "Avaliar o resultado de uma medição na construção de um argumento consistente.",
  "H14": "Avaliar proposta de intervenção na realidade utilizando conhecimentos geométricos relacionados a grandezas e medidas.",
  "H15": "Identificar a relação de dependência entre grandezas.",
  "H16": "Resolver situação-problema envolvendo a variação de grandezas, direta ou inversamente proporcionais.",
  "H17": "Analisar informações envolvendo a variação de grandezas como recurso para a construção de argumentação.",
  "H18": "Avaliar propostas de intervenção na realidade envolvendo variação de grandezas.",
  "H19": "Identificar representações algébricas que expressem a relação entre grandezas.",
  "H20": "Interpretar gráfico cartesiano que represente relações entre grandezas.",
  "H21": "Resolver situação-problema cuja modelagem envolva conhecimentos algébricos.",
  "H22": "Utilizar conhecimentos algébricos/geométricos como recurso para a construção de argumentação.",
  "H23": "Avaliar propostas de intervenção na realidade utilizando conhecimentos algébricos.",
  "H24": "Utilizar informações expressas em gráficos ou tabelas para fazer inferências.",
  "H25": "Resolver problema com dados apresentados em tabelas ou gráficos.",
  "H26": "Analisar informações expressas em gráficos ou tabelas como recurso para a construção de argumentos.",
  "H27": "Calcular medidas de tendência central ou de dispersão de um conjunto de dados expressos em uma tabela de frequências de dados agrupados (não em classes) ou em gráficos.",
  "H28": "Resolver situação-problema que envolva conhecimentos de estatística e probabilidade.",
  "H29": "Utilizar conhecimentos de estatística e probabilidade como recurso para a construção de argumentação.",
  "H30": "Avaliar propostas de intervenção na realidade utilizando conhecimentos de estatística e probabilidade."
 }
};
/* competência de área de cada habilidade */
const FAIXAS={
  MAT:[[1,5,1],[6,9,2],[10,14,3],[15,18,4],[19,23,5],[24,26,6],[27,30,7]],
  LP:[[1,4,1],[5,8,2],[9,11,3],[12,14,4],[15,17,5],[18,20,6],[21,24,7],[25,27,8],[28,30,9]]
};
function competenciaEnem(comp,cod){
  const n=parseInt(String(cod).replace(/\D/g,""),10);
  const f=(FAIXAS[comp]||[]).find(x=>n>=x[0]&&n<=x[1]);
  return f?f[2]:null;
}
/* v119 — as outras duas áreas e a ligação disciplina → área vêm de enem.js (matriz oficial completa).
   Chaves internas de ENEM_HAB: "LP" (Linguagens, como sempre), "MAT", "NAT", "HUM". */
const ME=raiz.MatrizEnem||null;
if(ME){
  ["NAT","HUM"].forEach(a=>{
    ENEM_HAB[a]=ME.habilidades(a);
    FAIXAS[a]=ME.areas[a].competencias.map(c=>{
      const ns=c.habs.map(h=>parseInt(h.h.slice(1),10)); return [Math.min.apply(null,ns),Math.max.apply(null,ns),c.n]; });
  });
}
const AREA={MAT:"Matemática",LP:"Linguagens",NAT:"Ciências da Natureza",HUM:"Ciências Humanas"};
const AREA_DE_CHAVE={LP:"LING",MAT:"MAT",NAT:"NAT",HUM:"HUM"};          // chave de ENEM_HAB → código da área
const CHAVE_DE_AREA={LING:"LP",LP:"LP",MAT:"MAT",NAT:"NAT",HUM:"HUM"};   // área → chave de ENEM_HAB
const semAc=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
/* disciplina (texto livre) → "MAT", "LP" ou "OUT" (a 'comp' que o resto do app já usa) */
function compDeDisc(d){
  const n=semAc(d);
  if(/^matem/.test(n)) return "MAT";
  if(/^(lingua )?portugues$|^lingua portuguesa$|^portugu/.test(n)) return "LP";
  return "OUT";
}
function nomeCanonico(d,comp){ return comp==="MAT"?"Matemática":comp==="LP"?"Língua Portuguesa":String(d||"").trim(); }
/* chave de ENEM_HAB da questão (ou da disciplina); null quando não dá para saber */
function chaveEnem(q){
  if(q.area&&CHAVE_DE_AREA[String(q.area).toUpperCase()]) return CHAVE_DE_AREA[String(q.area).toUpperCase()];
  const c=compDeDisc(q.disc||"");
  if(c==="MAT"||c==="LP") return c;
  if(!q.disc&&(q.comp==="MAT"||q.comp==="LP")) return q.comp;
  const a=ME?ME.areaDeDisciplina(q.disc):null;
  return a?CHAVE_DE_AREA[a]:null;
}
function rotuloEnem(comp,cod){
  const t=(ENEM_HAB[comp]||{})[cod];
  return (AREA[comp]||comp)+" · "+cod+(t?" — "+t:"");
}

/* ── limpeza e validação ─────────────────────────────────────────── */
const txt=s=>String(s==null?"":s).replace(/[ \t]+/g," ").replace(/\s*\n\s*/g,"\n").trim();
const base=s=>txt(s).toLowerCase().replace(/\s+/g," ");
function hash(s){
  let h1=0x811c9dc5, h2=0x01000193;
  for(let i=0;i<s.length;i++){
    h1=(h1^s.charCodeAt(i))>>>0; h1=Math.imul(h1,16777619)>>>0;
    h2=(h2^s.charCodeAt(i))>>>0; h2=Math.imul(h2,2166136261)>>>0;
  }
  return h1.toString(36)+h2.toString(36);
}
function chaveDe(q){
  return "k"+hash(base(q.enun)+"|"+(q.alts||[]).map(base).join("|")+"|"+(q.fig?String(q.fig).length:0));
}
const novoId=()=>"q"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* matrizSaepe(comp) → {D19:"texto",...}; quando vem, códigos fora dela são recusados */
/* nomes alternativos aceitos (uma IA costuma escrever "enunciado", "alternativas", "habilidade"…) */
function comAliases(q){
  const o=Object.assign({},q);
  [["enun","enunciado"],["alts","alternativas"],["correta","gabarito"],["enem","habilidade"],
   ["disc","disciplina"],["assunto","tema"],["fig","figura"]].forEach(([a,b])=>{ if(o[a]==null&&o[b]!=null) o[a]=o[b]; });
  return o;
}
function normalizar(q0,opc){
  opc=opc||{};
  const q=comAliases(q0||{});
  const erros=[], avisos=[];
  const r={};
  /* disciplina e etapa */
  const legado=(String(q.comp||"").toUpperCase()==="MAT"||String(q.comp||"").toUpperCase()==="LP");
  let disc=txt(q.disc);
  if(!disc&&legado) disc=String(q.comp).toUpperCase()==="MAT"?"Matemática":"Língua Portuguesa";
  if(!disc&&opc.discPadrao) disc=txt(opc.discPadrao);
  if(!disc) erros.push('falta a disciplina (campo "disc", por exemplo "Geografia")');
  r.comp=disc?compDeDisc(disc):"OUT";
  r.disc=nomeCanonico(disc,r.comp);
  let et=semAc(q.etapa).replace(/\s/g,"");
  et=/^(em|medio|ensinomedio)$/.test(et)?"EM":/^(ef|fundamental|ensinofundamental)$/.test(et)?"EF":"";
  if(!et) et=(opc.etapaPadrao==="EM"||opc.etapaPadrao==="EF")?opc.etapaPadrao:(legado?"EM":"");
  if(!et) erros.push('falta a etapa ("EF" para Fundamental ou "EM" para Médio)');
  r.etapa=et;
  r.enun=txt(q.enun);
  if(!r.enun) erros.push("enunciado vazio");
  r.alts=Array.isArray(q.alts)?q.alts.map(txt):[];
  if(r.alts.length!==5||r.alts.some(a=>!a)) erros.push("precisa de 5 alternativas preenchidas (A a E)");
  const letra=String(q.correta==null?"":q.correta).trim().toUpperCase();
  r.correta=Number.isInteger(q.correta)?q.correta:(letra.length===1?"ABCDE".indexOf(letra):-1);
  if(!(r.correta>=0&&r.correta<5)) erros.push("gabarito ausente ou fora de A–E");
  r.fig=q.fig&&/^data:image\/(png|jpe?g);base64,/i.test(String(q.fig))?String(q.fig):null;
  if(q.fig&&!r.fig) erros.push("figura precisa ser PNG ou JPEG (SVG ainda não é aceito)");
  r.figW=r.fig?(+q.figW||0):0; r.figH=r.fig?(+q.figH||0):0;
  if(q.saeb!=null||q.SAEB!=null) erros.push("o pacote traz código SAEB; converta para SAEPE antes de importar");
  /* área ENEM (só o Médio usa) */
  r.area=null;
  const chave=chaveEnem({disc:r.disc,comp:r.comp,area:q.area});
  if(chave) r.area=AREA_DE_CHAVE[chave];
  /* descritor SAEPE: só existe para Matemática e Língua Portuguesa */
  r.saepe=q.saepe?String(q.saepe).toUpperCase().replace(/\s/g,""):null;
  if(r.saepe) r.saepe=r.saepe.replace(/^D0+(\d)/,"D$1");          // D06 → D6, como na matriz
  if(r.saepe&&r.comp==="OUT"){ avisos.push("descritor SAEPE só existe para Matemática e Língua Portuguesa; ignorado"); r.saepe=null; }
  if(r.saepe&&r.etapa==="EF"){ avisos.push("descritor SAEPE ignorado no Fundamental"); r.saepe=null; }
  if(r.saepe){
    if(!/^D\d{1,2}$/.test(r.saepe)) erros.push("descritor SAEPE inválido: "+r.saepe);
    else if(opc.matrizSaepe){
      const m=opc.matrizSaepe(r.comp)||{};
      if(Object.keys(m).length&&!m[r.saepe]) erros.push("descritor "+r.saepe+" não existe na matriz SAEPE de "+r.comp);
    }
  }
  /* habilidade ENEM: só no Médio */
  r.enem=q.enem?String(q.enem).toUpperCase().replace(/\s/g,""):null;
  if(r.enem&&r.etapa==="EF"){ avisos.push("a matriz ENEM só vale para o Médio; habilidade ignorada no Fundamental"); r.enem=null; }
  if(r.enem){
    if(!chave) erros.push('não consegui descobrir a área ENEM de "'+r.disc+'"; informe "area": LING, MAT, NAT ou HUM');
    else if(!(ENEM_HAB[chave]||{})[r.enem]) erros.push("habilidade ENEM inválida para "+(AREA[chave]||chave)+": "+r.enem+" (use H1 a H30)");
  }
  /* Médio sem habilidade: entra como RASCUNHO e só pode ser usada depois que o professor registrar */
  r.faltaHab=false;
  if(r.etapa==="EM"&&!r.enem&&!r.saepe){
    if(!chave) erros.push('no Médio a questão precisa de uma habilidade ENEM, e não consegui descobrir a área de "'+r.disc+'"; informe "area": LING, MAT, NAT ou HUM');
    else { r.faltaHab=true; avisos.push("falta a habilidade ENEM — fica como rascunho até você registrar"); }
  }
  r.nivel=PADROES.indexOf(q.nivel)>=0?q.nivel:null;
  if(q.nivel&&!r.nivel) avisos.push("nível desconhecido: "+q.nivel);
  /* nível numérico da escala SAEPE (opcional): alimenta a dificuldade do item na TRI */
  r.escala=(Number.isInteger(+q.escala)&&q.escala!==""&&q.escala!=null&&+q.escala>=1&&+q.escala<=12)?+q.escala:null;
  r.assunto=txt(q.assunto);
  if(r.etapa==="EF"&&!r.assunto){ r.assunto="Sem assunto"; avisos.push("sem assunto — informe o campo \"assunto\""); }
  r.precisaFig=!!(q.precisa_figura||q.precisaFig)&&!r.fig;
  if(r.precisaFig) avisos.push("a questão depende de figura; fica como rascunho até a figura ser colocada");
  r.status=(q.status==="revisada"&&!r.faltaHab&&!r.precisaFig)?"revisada":"rascunho";
  r.origem=txt(q.origem)||"importada";
  r.usos=Array.isArray(q.usos)?q.usos.filter(u=>u&&(u.prova||u.rotulo)).map(u=>({prova:u.prova||null,rotulo:txt(u.rotulo),quando:+u.quando||0})):[];
  r.criada=+q.criada||Date.now();
  r.chave=chaveDe(r);
  r.id=q.id&&/^q[\w-]+$/.test(q.id)?q.id:novoId();
  return {q:erros.length?null:r, erros, avisos};
}

function lerPacote(texto,opc){
  let t=String(texto||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"");
  const a=t.indexOf("{"), b=t.indexOf("["), i=(b>=0&&(a<0||b<a))?b:a;
  if(i>0) t=t.slice(i);
  let dados;
  try{ dados=JSON.parse(t); }catch(e){ return {ok:[],rejeitadas:[],erro:"não consegui ler como JSON"}; }
  const lista=Array.isArray(dados)?dados:(dados&&dados.questoes);
  if(!Array.isArray(lista)) return {ok:[],rejeitadas:[],erro:"não encontrei a lista de questões"};
  const ok=[], rej=[], avisos=[];
  const vistas=new Set();
  lista.forEach((q,n)=>{
    const r=normalizar(q||{},opc);
    if(!r.q){ rej.push({n:n+1,motivos:r.erros}); return; }
    if(vistas.has(r.q.chave)){ rej.push({n:n+1,motivos:["repetida dentro do próprio pacote"]}); return; }
    vistas.add(r.q.chave); ok.push(r.q);
    r.avisos.forEach(x=>avisos.push({n:n+1,aviso:x}));
  });
  return {ok,rejeitadas:rej,avisos,erro:null};
}

function exportar(lista){
  return JSON.stringify({formato:"dbm-banco-v1",exportado:new Date().toISOString(),
    questoes:lista},null,1);
}

/* ── armazenamento ───────────────────────────────────────────────── */
let BDQ=null; const MEM=new Map(); let semBD=false;
function abrir(){
  return new Promise(res=>{
    if(BDQ) return res(BDQ);
    if(semBD||!raiz.indexedDB){ semBD=true; return res(null); }
    let req; try{ req=raiz.indexedDB.open("dbm_banco",1); }catch(e){ semBD=true; return res(null); }
    req.onupgradeneeded=()=>{ try{ req.result.createObjectStore("q",{keyPath:"id"}); }catch(e){} };
    req.onsuccess=()=>{ BDQ=req.result; res(BDQ); };
    req.onerror=()=>{ semBD=true; res(null); };
  });
}
/* questão de antes da v119 não tem disc/etapa: lê-se como Matemática/Língua Portuguesa do Médio (nada é regravado) */
function completar(q){
  if(!q.disc) q.disc=q.comp==="LP"?"Língua Portuguesa":"Matemática";
  if(!q.etapa) q.etapa="EM";
  if(q.area===undefined){ const k=chaveEnem(q); q.area=k?AREA_DE_CHAVE[k]:null; }
  if(q.faltaHab==null) q.faltaHab=false;
  return q;
}
function todas(){
  return abrir().then(db=>new Promise(res=>{
    if(!db) return res(Array.from(MEM.values()).map(completar));
    const out=[];
    try{
      const c=db.transaction("q","readonly").objectStore("q").openCursor();
      c.onsuccess=ev=>{ const x=ev.target.result; if(!x) return res(out); out.push(completar(x.value)); x.continue(); };
      c.onerror=()=>res(out);
    }catch(e){ res(out); }
  }));
}
function gravarTodas(lista){
  return abrir().then(db=>new Promise(res=>{
    if(!db){ lista.forEach(q=>MEM.set(q.id,q)); return res(true); }
    try{
      const tx=db.transaction("q","readwrite"), st=tx.objectStore("q");
      lista.forEach(q=>st.put(q));
      tx.oncomplete=()=>res(true); tx.onerror=()=>res(false); tx.onabort=()=>res(false);
    }catch(e){ res(false); }
  }));
}
/* importa sem duplicar: a mesma questão (enunciado+alternativas) entra uma vez só */
function importar(novas){
  return todas().then(atuais=>{
    const tem=new Set(atuais.map(q=>q.chave));
    const entram=[], repetidas=[];
    novas.forEach(q=>{ if(tem.has(q.chave)) repetidas.push(q); else { tem.add(q.chave); entram.push(q); } });
    return gravarTodas(entram).then(ok=>({entraram:ok?entram.length:0,repetidas:repetidas.length,falhou:!ok}));
  });
}
function atualizar(id,remendo){
  return todas().then(l=>{
    const q=l.find(x=>x.id===id); if(!q) return false;
    Object.assign(q,remendo); q.chave=chaveDe(q);
    q.faltaHab=(q.etapa==="EM"&&!q.enem&&!q.saepe);
    if(q.faltaHab) q.status="rascunho";
    return gravarTodas([q]);
  });
}
function remover(id){
  return abrir().then(db=>new Promise(res=>{
    if(!db){ MEM.delete(id); return res(true); }
    try{
      const tx=db.transaction("q","readwrite"); tx.objectStore("q").delete(id);
      tx.oncomplete=()=>res(true); tx.onerror=()=>res(false);
    }catch(e){ res(false); }
  }));
}
/* uma questão usada fica marcada para sempre — nunca volta a ser sorteada */
function marcarUso(ids,uso){
  return todas().then(l=>{
    const quais=l.filter(q=>ids.indexOf(q.id)>=0);
    quais.forEach(q=>{ q.usos=(q.usos||[]).concat([{prova:uso.prova||null,rotulo:uso.rotulo||"",quando:uso.quando||Date.now()}]); });
    return gravarTodas(quais);
  });
}
/* deixa os usos de UMA prova/simulado exatamente iguais às questões que ele tem agora:
   o que saiu do caderno volta a ficar disponível; o que entrou fica marcado */
function sincronizarUsos(provaId,rotulo,ids){
  const set=new Set(ids||[]);
  return todas().then(l=>{
    const mudou=[];
    l.forEach(q=>{
      const us=q.usos||[];
      const tem=us.some(u=>u.prova===provaId);
      if(set.has(q.id)&&!tem){
        q.usos=us.concat([{prova:provaId,rotulo:rotulo||"",quando:Date.now()}]); mudou.push(q);
      }else if(!set.has(q.id)&&tem){
        q.usos=us.filter(u=>u.prova!==provaId); mudou.push(q);
      }
    });
    return mudou.length?gravarTodas(mudou):true;
  });
}
function limparTudo(){
  return abrir().then(db=>new Promise(res=>{
    if(!db){ MEM.clear(); return res(true); }
    try{ const tx=db.transaction("q","readwrite"); tx.objectStore("q").clear();
      tx.oncomplete=()=>res(true); tx.onerror=()=>res(false); }catch(e){ res(false); }
  }));
}

/* ── contagens por descritor ─────────────────────────────────────── */
function contagem(lista,campo){
  const m={};
  lista.forEach(q=>{
    const c=q[campo]; if(!c) return;
    const x=m[c]||(m[c]={cod:c,total:0,ineditas:0,usadas:0,rascunho:0,revisadas:0});
    x.total++;
    if(q.usos&&q.usos.length) x.usadas++;
    else if(q.status==="revisada"){ x.ineditas++; }
    if(q.status==="rascunho") x.rascunho++; else x.revisadas++;
  });
  return m;
}
const numCod=c=>parseInt(String(c).replace(/\D/g,""),10)||0;
const porCodigo=(a,b)=>numCod(a)-numCod(b);

/* ── montagem ────────────────────────────────────────────────────── */
function disponiveis(pool,o){
  return pool.filter(q=>{
    if(q.usos&&q.usos.length) return false;
    if(!o.aceitaRascunho&&q.status!=="revisada") return false;
    if(q.faltaHab) return false;                                   // Médio sem habilidade ENEM não pode ser usada
    if(q.precisaFig&&!q.fig) return false;                         // depende de figura que ainda não foi colocada
    if(!q[o.campo]) return false;
    if(o.comp&&q.comp!==o.comp) return false;
    if(o.disc&&q.disc&&semAc(q.disc)!==semAc(o.disc)) return false;
    if(o.etapa&&q.etapa&&q.etapa!==o.etapa) return false;
    if(o.campo==="saepe"&&o.niveis&&o.niveis.length&&o.niveis.indexOf(q.nivel)<0) return false;
    return true;
  });
}
const ordemQ=(a,b)=>(a.status===b.status?0:(a.status==="revisada"?-1:1))||(a.criada-b.criada)||(a.id<b.id?-1:1);

/* reparte nq entre os descritores da forma mais equilibrada possível,
   respeitando o que existe no banco; o que sobra vai para quem ainda tem */
function repartir(cods,nq,cap){
  const m=Math.min(cods.length,nq);
  const ativos=cods.slice(0,m);
  const quota={}; ativos.forEach(c=>quota[c]=0);
  let falta=nq;
  const folga=c=>(cap[c]||0)-quota[c];
  let mudou=true;
  while(falta>0&&mudou){
    mudou=false;
    /* a cada rodada, quem tem menos recebe primeiro; empate: maior folga, depois a ordem pedida */
    const ordem=ativos.map((c,i)=>({c,i})).filter(x=>folga(x.c)>0)
      .sort((a,b)=>(quota[a.c]-quota[b.c])||(folga(b.c)-folga(a.c))||(a.i-b.i));
    for(const x of ordem){ if(falta<=0) break; if(folga(x.c)>0){ quota[x.c]++; falta--; mudou=true; } }
  }
  return {quota,faltam:falta,ativos};
}

/* escolhe n questões de um descritor espalhando os níveis disponíveis */
function escolher(cand,n){
  const rest=cand.slice().sort(ordemQ);
  const out=[];
  const niveis=[]; rest.forEach(q=>{ const r=rankNivel(q.nivel); if(niveis.indexOf(r)<0) niveis.push(r); });
  niveis.sort((a,b)=>a-b);
  const alvo=[];
  if(n<=niveis.length){
    for(let i=0;i<n;i++) alvo.push(niveis[n===1?Math.floor((niveis.length-1)/2):Math.round(i*(niveis.length-1)/(n-1))]);
  }else{
    for(let i=0;i<n;i++) alvo.push(niveis[i%niveis.length]);
  }
  alvo.forEach(r=>{
    let i=rest.findIndex(q=>rankNivel(q.nivel)===r);
    if(i<0) i=0;
    if(rest.length) out.push(rest.splice(i,1)[0]);
  });
  return out;
}

/* o() = {pool,comp,campo,nq,descritores,niveis,aceitaRascunho,usosPorDesc} */
function montar(o){
  const disp=disponiveis(o.pool,o);
  const porDesc={};
  disp.forEach(q=>{ (porDesc[q[o.campo]]=porDesc[q[o.campo]]||[]).push(q); });
  let cods=(o.descritores&&o.descritores.length?o.descritores.slice():Object.keys(porDesc).sort(porCodigo));
  const hist=o.usosPorDesc||{};
  /* com menos questões que descritores, vence quem foi menos trabalhado */
  const naoContemplados=[];
  if(cods.length>o.nq){
    const pri=cods.map((c,i)=>({c,i,h:hist[c]||0,sem:(porDesc[c]||[]).length?0:1}))
      .sort((a,b)=>(a.sem-b.sem)||(a.h-b.h)||(a.i-b.i));
    const fica=pri.slice(0,o.nq).map(x=>x.c);
    cods.forEach(c=>{ if(fica.indexOf(c)<0) naoContemplados.push(c); });
    cods=cods.filter(c=>fica.indexOf(c)>=0);
  }
  const cap={}; cods.forEach(c=>cap[c]=(porDesc[c]||[]).length);
  const rep=repartir(cods,o.nq,cap);
  const itens=[];
  cods.forEach((c,ci)=>{
    escolher(porDesc[c]||[],rep.quota[c]||0).forEach(q=>itens.push({q,cod:c,ci}));
  });
  /* mais fáceis primeiro; dentro do mesmo nível, a ordem dos descritores pedida */
  itens.sort((a,b)=>(rankNivel(a.q.nivel)-rankNivel(b.q.nivel))||(a.ci-b.ci));
  const semBanco=cods.filter(c=>!(porDesc[c]||[]).length);
  const porCod={}; itens.forEach(x=>porCod[x.cod]=(porCod[x.cod]||0)+1);
  return {itens,faltam:rep.faltam,semBanco,naoContemplados,porCod,
    solicitados:o.descritores&&o.descritores.length?o.descritores.slice():cods};
}

/* troca uma questão por outra do MESMO descritor. modo: "mais" | "menos" | "outra" */
function trocar(o,itens,indice,modo){
  const atual=itens[indice]; if(!atual) return null;
  const usadas=new Set(itens.map(x=>x.q.id));
  const disp=disponiveis(o.pool,o).filter(q=>q[o.campo]===atual.cod&&!usadas.has(q.id)).sort(ordemQ);
  const r0=rankNivel(atual.q.nivel);
  let cand;
  if(modo==="mais") cand=disp.filter(q=>rankNivel(q.nivel)>r0).sort((a,b)=>rankNivel(a.nivel)-rankNivel(b.nivel)||ordemQ(a,b));
  else if(modo==="menos") cand=disp.filter(q=>rankNivel(q.nivel)<r0).sort((a,b)=>rankNivel(b.nivel)-rankNivel(a.nivel)||ordemQ(a,b));
  else cand=disp.slice().sort((a,b)=>Math.abs(rankNivel(a.nivel)-r0)-Math.abs(rankNivel(b.nivel)-r0)||ordemQ(a,b));
  return cand.length?cand[0]:null;
}

/* ── modelo de arquivo e pedido para a IA ───────────────────────────
   O professor (ou quem receber o app) baixa o modelo, ou cola o pedido numa IA
   junto com as questões dele, e sobe o resultado. O formato é o mesmo que lerPacote lê. */
function modeloPacote(o){
  o=o||{};
  const disc=txt(o.disc)||"Matemática", etapa=o.etapa==="EF"?"EF":"EM";
  const comp=compDeDisc(disc), ch=chaveEnem({disc:nomeCanonico(disc,comp),comp});
  const ex=(n)=>{
    const q={disc:nomeCanonico(disc,comp),etapa,
      enun:"Escreva aqui o enunciado da questão "+n+".",
      alts:["Primeira alternativa","Segunda alternativa","Terceira alternativa","Quarta alternativa","Quinta alternativa"],
      correta:"ABCDE"[(n*2)%5]};
    if(etapa==="EM"){ if(ch) q.enem="H"+(n===1?1:7); if(ch&&AREA_DE_CHAVE[ch]) q.area=AREA_DE_CHAVE[ch]; }
    else q.assunto=n===1?"Primeiro assunto":"Segundo assunto";
    return q; };
  return JSON.stringify({formato:"dbm-banco-v1",questoes:[ex(1),ex(2)]},null,1);
}
function pedidoParaIA(o){
  o=o||{};
  const disc=txt(o.disc)||"Matemática", etapa=o.etapa==="EF"?"EF":"EM";
  const comp=compDeDisc(disc), ch=etapa==="EM"?chaveEnem({disc:nomeCanonico(disc,comp),comp}):null;
  let t="Converta as questões que vou colar abaixo para o modelo JSON abaixo. Responda SOMENTE com o JSON, sem comentários.\n\n"+
    "REGRAS\n"+
    "- Cada questão tem exatamente 5 alternativas (A a E), na ordem original. Não invente alternativas.\n"+
    '- "correta" é a letra do gabarito (A, B, C, D ou E). Se eu não informei o gabarito, deixe "correta" vazio e me avise no fim.\n'+
    '- "disc" = "'+nomeCanonico(disc,comp)+'"; "etapa" = "'+etapa+'" ('+(etapa==="EM"?"Ensino Médio":"Ensino Fundamental")+").\n"+
    "- Use símbolos matemáticos normais (x², √, ½) e mantenha o texto da questão como está; só corrija erros de digitação.\n"+
    "- Se a questão tiver figura, gráfico ou tabela que não dá para escrever em texto, deixe o texto da questão completo e acrescente \"precisa_figura\": true (eu envio a imagem depois).\n";
  if(etapa==="EM"){
    t+='- Médio: cada questão precisa de "enem": a habilidade da Matriz de Referência do ENEM'+(ch?" ("+AREA[ch]+")":"")+', no formato "H7", escolhida da lista abaixo. Se ficar em dúvida entre duas, escolha a mais específica.\n';
    if(ch&&ENEM_HAB[ch]){
      t+="\nHABILIDADES — "+AREA[ch]+"\n"+Object.keys(ENEM_HAB[ch]).map(h=>h+" — "+ENEM_HAB[ch][h]).join("\n")+"\n";
    }else t+='- Informe também "area": LING (Linguagens), MAT (Matemática), NAT (Natureza) ou HUM (Humanas).\n';
    t+='- Opcional: "assunto" (tema curto).\n';
  }else{
    t+='- Fundamental: cada questão precisa de "assunto" (tema curto, por exemplo "Frações" ou "Revolução Industrial"). Não use habilidade ENEM.\n';
  }
  t+="\nMODELO\n"+modeloPacote({disc,etapa})+"\n\nQUESTÕES:\n(cole aqui as suas questões)";
  return t;
}

raiz.Banco={PADROES,rankNivel,ENEM_HAB,competenciaEnem,rotuloEnem,AREA,
  compDeDisc,chaveEnem,AREA_DE_CHAVE,CHAVE_DE_AREA,modeloPacote,pedidoParaIA,
  normalizar,lerPacote,exportar,chaveDe,
  abrir,todas,importar,atualizar,remover,marcarUso,sincronizarUsos,limparTudo,gravarTodas,
  contagem,porCodigo,disponiveis,repartir,escolher,montar,trocar};
})(typeof window!=="undefined"?window:globalThis);
