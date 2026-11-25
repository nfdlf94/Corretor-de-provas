/* notas-pdf.js — o PDF das notas.

   Depois de cada avaliação o professor precisa de um documento que se
   explique sozinho: quem fez, quanto tirou e o que falta corrigir. Este
   arquivo só DESENHA — quem monta as seções a partir do estado do app é o
   index.html (`secaoDeNotasDaProva` e companhia). Separar assim deixa o
   desenho testável sem subir a tela inteira.

   Uma "seção" é uma tabela com cabeçalho próprio, e o PDF pode ter várias:
   uma prova, um período inteiro ou o ano todo (encerramento).

   secao = {
     titulo, selo?,                       // "Avaliação 2", "RECUPERAÇÃO ANUAL FINAL"
     meta:[[rotulo,valor],...],           // escola, turma, disciplina, período...
     kpis:[{v,l}],                        // números de destaque
     colunas:[{t,w,al?,b?}],              // w em mm; al:"r"|"c"; b:true = negrito
     linhas:[[...]],                      // uma por estudante
     cor?:(linha,coluna)=>[r,g,b]|null,   // cor de uma célula
     nota?:string                         // observação ao pé da tabela
   }
   opcoes = {professor, versao, tituloDoc} */
"use strict";

(function(raiz){
  const AZUL=[63,91,58], NOITE=[10,11,9], VERM=[179,38,30], VERDE=[124,154,106],
        TXT=[22,26,36], CINZA=[110,118,132], FIO=[218,222,230], ZEBRA=[245,247,252];
  const W=210, H=297, M=14, UTIL=W-2*M;

  /* o que não cabe na fonte embutida vira equivalente simples; sem isso uma
     seta ou um traço longo vira quadradinho no PDF */
  const limpo=t=>String(t==null?"":t).replace(/[–—]/g,"-")
    .replace(/[\u0002-\u0007\u000e\u000f]/g,"");

  function montarPdfNotas(JsPDF, secoes, opcoes){
    const o=opcoes||{};
    const doc=new JsPDF({unit:"mm",format:"a4",compress:true});
    let FT="helvetica";
    if(typeof prepararFontes==="function"){
      try{ FT=prepararFontes(doc)||"helvetica"; }catch(e){ FT="helvetica"; }
    }
    const geradoEm=new Date().toLocaleString("pt-BR");
    let pagina=0, y=0, tituloAtual="";

    const rodape=()=>{
      doc.setDrawColor(...FIO); doc.setLineWidth(0.25); doc.line(M,H-13,W-M,H-13);
      doc.setFont(FT,"normal"); doc.setFontSize(6.5); doc.setTextColor(...CINZA);
      doc.text(limpo(o.tituloDoc||"Notas")+" · gerado em "+geradoEm+
        (o.versao?" · app "+o.versao:""),M,H-9);
      doc.text("pág. "+pagina,W-M,H-9,{align:"right"});
    };
    const faixa=()=>{
      doc.setFillColor(...NOITE); doc.rect(0,0,W,12,"F");
      doc.setFillColor(...AZUL);  doc.rect(0,12,W,1.1,"F");
      doc.setFillColor(...VERDE); doc.rect(W-34,12,34,1.1,"F");
      doc.setTextColor(255,255,255); doc.setFont(FT,"bold"); doc.setFontSize(7.5);
      doc.text("DESBUGANDO A MATEMÁTICA · NOTAS",M,7.6);
      doc.setFont(FT,"normal");
      doc.text(limpo(tituloAtual).slice(0,60),W-M,7.6,{align:"right"});
    };
    const novaPagina=()=>{
      /* o jsPDF já nasce com uma página: a primeira seção usa essa */
      if(pagina){ rodape(); doc.addPage(); }
      pagina++;
      faixa(); y=22;
    };
    const cabecalhoTabela=(S)=>{
      doc.setFont(FT,"bold"); doc.setFontSize(7); doc.setTextColor(...CINZA);
      let x=M;
      S.colunas.forEach(c=>{
        const al=c.al==="r"?"right":(c.al==="c"?"center":"left");
        const px=al==="right"?x+c.w-1.5:(al==="center"?x+c.w/2:x+1.5);
        doc.text(limpo(c.t).toUpperCase(),px,y,{align:al}); x+=c.w; });
      doc.setDrawColor(...TXT); doc.setLineWidth(0.4); doc.line(M,y+1.6,W-M,y+1.6);
      y+=6;
    };

    (secoes||[]).forEach(S=>{
      tituloAtual=S.titulo||"";
      novaPagina();

      /* título da seção + selo */
      doc.setFont(FT,"bold"); doc.setFontSize(15); doc.setTextColor(...NOITE);
      const tit=doc.splitTextToSize(limpo(S.titulo||"Notas"),UTIL-(S.selo?58:0));
      tit.forEach(l=>{ doc.text(l,M,y); y+=6.4; });
      if(S.selo){
        const sw=doc.getTextWidth(limpo(S.selo))+8;
        doc.setFillColor(...VERM); doc.roundedRect(W-M-sw,y-tit.length*6.4-2,sw,6.6,1.4,1.4,"F");
        doc.setTextColor(255,255,255); doc.setFontSize(7);
        doc.text(limpo(S.selo),W-M-sw/2,y-tit.length*6.4+2.3,{align:"center"});
      }
      doc.setFillColor(...AZUL); doc.rect(M,y-3.4,18,0.9,"F"); y+=2.6;

      /* metadados em duas colunas */
      doc.setFontSize(8.2);
      const metas=(S.meta||[]).filter(m=>m&&m[1]!=null&&m[1]!=="");
      metas.forEach((m,i)=>{
        const col=i%2, x=M+col*(UTIL/2);
        doc.setFont(FT,"bold"); doc.setTextColor(...CINZA);
        doc.text(limpo(m[0]).toUpperCase(),x,y,{});
        doc.setFont(FT,"normal"); doc.setTextColor(...TXT);
        doc.text(doc.splitTextToSize(limpo(m[1]),UTIL/2-26)[0],x+24,y);
        if(col===1||i===metas.length-1) y+=4.6;
      });
      y+=2;

      /* números de destaque */
      if(S.kpis&&S.kpis.length){
        const n=S.kpis.length, gap=3, lw=(UTIL-gap*(n-1))/n;
        S.kpis.forEach((k,i)=>{
          const x=M+i*(lw+gap);
          doc.setFillColor(...ZEBRA); doc.roundedRect(x,y,lw,15,1.6,1.6,"F");
          doc.setFont(FT,"bold"); doc.setFontSize(14);
          doc.setTextColor(...(k.cor||NOITE)); doc.text(limpo(k.v),x+3.2,y+7.4);
          doc.setFont(FT,"normal"); doc.setFontSize(6.4); doc.setTextColor(...CINZA);
          doc.text(limpo(k.l).toUpperCase(),x+3.2,y+12);
        });
        y+=20;
      }

      cabecalhoTabela(S);
      const passo=5.2;
      (S.linhas||[]).forEach((L,i)=>{
        /* nome comprido quebra: a linha cresce */
        const nl=Math.max(1,...S.colunas.map((c,k)=>
          doc.splitTextToSize(limpo(L[k]),c.w-3).length));
        const alt=nl*4+1.4;
        if(y+alt>H-17){ novaPagina(); cabecalhoTabela(S); }
        if(i%2===1){ doc.setFillColor(...ZEBRA); doc.rect(M,y-3.6,UTIL,alt,"F"); }
        let x=M;
        S.colunas.forEach((c,k)=>{
          const cor=(S.cor&&S.cor(L,k))||TXT;
          doc.setFont(FT,c.b?"bold":"normal"); doc.setFontSize(8); doc.setTextColor(...cor);
          const linhas=doc.splitTextToSize(limpo(L[k]),c.w-3);
          const al=c.al==="r"?"right":(c.al==="c"?"center":"left");
          const px=al==="right"?x+c.w-1.5:(al==="center"?x+c.w/2:x+1.5);
          linhas.forEach((t,j)=>doc.text(t,px,y+j*4,{align:al}));
          x+=c.w;
        });
        y+=Math.max(passo,alt);
      });
      if(!(S.linhas||[]).length){
        doc.setFont(FT,"normal"); doc.setFontSize(9); doc.setTextColor(...CINZA);
        doc.text("Nenhum estudante para listar.",M+1.5,y); y+=6;
      }
      doc.setDrawColor(...FIO); doc.setLineWidth(0.3); doc.line(M,y-2,W-M,y-2);
      if(S.nota){
        y+=3; doc.setFont(FT,"normal"); doc.setFontSize(7.2); doc.setTextColor(...CINZA);
        doc.splitTextToSize(limpo(S.nota),UTIL).forEach(l=>{
          if(y>H-17) novaPagina(); doc.text(l,M,y); y+=3.7; });
      }
    });

    if(!pagina){ novaPagina(); doc.setFontSize(10); doc.setTextColor(...CINZA);
      doc.text("Nada a mostrar.",M,y); }
    rodape();
    return doc;
  }

  /* número no formato brasileiro, vazio quando não há */
  const nota1=x=>x==null||isNaN(x)?"-":Number(x).toFixed(1).replace(".",",");
  const nota2=x=>x==null||isNaN(x)?"-":Number(x).toFixed(2).replace(".",",");

  const api={montarPdfNotas, nota1, nota2};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  raiz.NotasPdf=api;
})(typeof window!=="undefined"?window:globalThis);
