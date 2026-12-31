'use strict';
// Each Reader pane owns its model, controls and current selection.
function createPlateControls($,element){
  const scenes={
    ratios: '<p>Choose a mark preset or click dots to toggle basis rows of <i>C</i> ⊆ <b>F</b><sub>2</sub><sup><i>n</i></sup>. Multiplying products modulo squares XORs their rows.</p>' +
      '<div id="presets" class="figure-controls" role="group" aria-label="Mark presets"></div>' +
      '<div id="matrix" class="p9-matrix" role="group" aria-label="Binary product basis"></div>' +
      '<div id="words" class="p9-words"></div>' +
      '<div id="metrics" class="p9-metrics"></div>' +
      '<div id="pairDetail" class="p9-detail"></div>' +
      '<p id="result" class="figure-result" role="status"></p>',
    correspondence: '<p>Select an oriented sign row <i>z</i> on <i>X</i><sub><i>H</i></sub> to trace its 3 outward arrows to <i>Y</i><sub><i>c</i></sub> and all 6 return arrows back to the fibre.</p>' +
      '<div id="rows" class="figure-controls" role="group" aria-label="Oriented sign rows"></div>' +
      '<svg id="bipartite" viewBox="0 0 360 208" role="img"></svg>' +
      '<div id="counts" class="p9-metrics"></div>' +
      '<p id="result" class="figure-result" role="status"></p>',
  };

  const PRESETS=[
    {id:'p4512',label:'[4, 5, 1, 2]',marks:[4,5,1,2],rows:[[1,1,1,0],[1,1,0,1]]},
    {id:'p451m1',label:'[4, 5, 1, −1]',marks:[4,5,1,-1],rows:[[1,1,1,0],[1,1,0,1]]},
    {id:'p12',label:'[1, 2]',marks:[1,2],rows:[[1,1]]},
    {id:'p1m1',label:'[1, −1]',marks:[1,-1],rows:[[1,1]]},
    {id:'p1m3',label:'[1, −3]',marks:[1,-3],rows:[[1,1]]},
  ];

  const SIGN_ROWS=[
    {id:0,label:'(+, +, +)',signs:[1,1,1]},
    {id:1,label:'(+, −, −)',signs:[1,-1,-1]},
    {id:2,label:'(−, +, −)',signs:[-1,1,-1]},
    {id:3,label:'(−, −, +)',signs:[-1,-1,1]},
  ];

  function gcd(a,b){
    a=Math.abs(a);b=Math.abs(b);
    while(b){const t=a%b;a=b;b=t;}
    return a||1;
  }

  function frac(num,den){
    if(den<0){num=-num;den=-den;}
    const g=gcd(num,den);
    num/=g;den/=g;
    const sign=num<0?'−':'';
    const abs=Math.abs(num);
    return den===1?sign+abs:sign+abs+'/'+den;
  }

  function isExceptionalRatio(a,b){
    return a===-b || a===-3*b || 3*a===-b;
  }

  let current=null;

  function show(scene){
    if(!scene || !scenes[scene]){current=null;return;}
    const model=$('model');
    const box=element('div','','figure-body nine-signs');
    box.innerHTML=scenes[scene];
    model.replaceChildren(box);
    $('caption').textContent=scene==='ratios'
      ? 'Theorem 1.1: finiteness requires \\(\\delta\\ge2\\) and \\(a_i/a_k\\in\\{-1,-3,-1/3\\}\\) for every weight-two word.'
      : 'Proposition 4.1: each oriented row agrees with itself at 3 positions and with each other row at 1, giving \\(BA(z)=2z+f^*(f(z))\\).';
    const el=id=>box.querySelector('#'+id);
    const result=el('result');

    function runRatios(){
      let presetIdx=0;
      let marks=[...PRESETS[0].marks];
      let rows=PRESETS[0].rows.map(r=>[...r]);

      const presetsEl=el('presets');
      const presetBtns=PRESETS.map((p,i)=>{
        const b=element('button',p.label);
        b.type='button';
        b.dataset.preset=p.id;
        b.onclick=()=>{
          presetIdx=i;
          marks=[...p.marks];
          rows=p.rows.map(r=>[...r]);
          draw();
        };
        presetsEl.append(b);
        return b;
      });

      function allNonzeroWords(){
        const map=new Map();
        const k=rows.length;
        for(let mask=1;mask<(1<<k);mask++){
          const w=marks.map(()=>0);
          for(let r=0;r<k;r++)if(mask&(1<<r))for(let c=0;c<marks.length;c++)w[c]^=rows[r][c];
          const key=w.join('');
          if(w.some(Boolean)&&!map.has(key))map.set(key,w);
        }
        return [...map.values()];
      }

      function weight(w){return w.reduce((s,v)=>s+v,0);}

      // The table stays in place while its dots change, so that a pressed dot keeps the keyboard focus.
      let dots=[], shown='';
      function buildTable(){
        const shape=marks.join()+'/'+rows.length;
        if(shape===shown)return;
        shown=shape;
        const table=element('table','');
        const thead=table.createTHead().insertRow();
        thead.append(element('th','Basis'));
        marks.forEach((m,i)=>thead.append(element('th','a'+(i+1)+' = '+(m<0?'−'+Math.abs(m):m))));
        const tbody=table.createTBody();
        dots=rows.map((row,ri)=>{
          const tr=tbody.insertRow();
          tr.append(element('th','c('+(ri+1)+')'));
          return row.map((bit,ci)=>{
            const btn=element('button','','p9-dot');
            btn.type='button';
            btn.dataset.row=String(ri);
            btn.dataset.col=String(ci);
            btn.onclick=()=>{rows[ri][ci]^=1;draw();};
            tr.insertCell().append(btn);
            return btn;
          });
        });
        el('matrix').replaceChildren(table);
      }

      function draw(){
        presetBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===presetIdx)));
        buildTable();
        rows.forEach((row,ri)=>row.forEach((bit,ci)=>{
          const btn=dots[ri][ci];
          btn.textContent=bit?'●':'○';
          btn.classList.toggle('on',Boolean(bit));
          btn.setAttribute('aria-pressed',String(Boolean(bit)));
          btn.setAttribute('aria-label','Row '+(ri+1)+', mark '+marks[ci]+': '+(bit?'included':'excluded'));
        }));

        const words=allNonzeroWords();
        const dim=words.length?Math.round(Math.log2(words.length+1)):0;
        const delta=words.length?Math.min(...words.map(weight)):0;
        const genus=delta>=2?delta-1:0;

        el('words').textContent=words.length
          ?'Nonzero words in C: '+words.map(w=>w.join('')+' (wt '+weight(w)+')').join(' · ')
          :'Nonzero words in C: none (zero subspace)';

        el('metrics').innerHTML=
          '<span>dim <i>r</i> = <b>'+dim+'</b></span>'+
          '<span>min distance <i>δ</i> = <b>'+(delta||'—')+'</b></span>'+
          '<span>min genus = <b>'+(delta?genus:'—')+'</b></span>';

        const pairs=words.filter(w=>weight(w)===2);
        const badPairs=[];
        const detailLines=pairs.map(w=>{
          const idx=[];
          w.forEach((b,i)=>{if(b)idx.push(i);});
          const a0=marks[idx[0]], b0=marks[idx[1]];
          const g=gcd(a0,b0);
          const a=a0/g, b=b0/g;
          const s=a+b, p=a*b, D=a-b;
          const ok=isExceptionalRatio(a0,b0);
          if(!ok)badPairs.push(w.join(''));
          const ratioStr=frac(a0,b0);
          const d2=D*D;
          const m3p=-3*p;
          const uTerm=m3p>=0?'U + '+m3p:'U − '+Math.abs(m3p);
          const u2p=s===0?'∞ (P has order\u00a02)':frac((3*s*s+4*p)*(3*s*s+4*p),(4*s)*(4*s));
          return '<div class="p9-pair">Word <b>'+w.join('')+'</b>: marks ('+a0+', '+b0+'), ratio '+ratioStr+
            ' <span class="'+(ok?'figure-cool':'figure-warm')+'">'+(ok?'∈ {−3, −1, −1/3}':'∉ {−3, −1, −1/3}')+'</span>'+
            '<br>Cubic: <i>V</i><sup>2</sup> = <i>U</i>(<i>U</i> + '+d2+')('+uTerm+'), <i>U</i>(2<i>P</i>) = '+u2p+'</div>';
        });
        el('pairDetail').innerHTML=detailLines.join('');

        let finite=true, msg='';
        if(dim===0){
          msg='Zero space (r = 0): no radicals adjoined.';
        }else if(delta===1){
          finite=false;
          msg='Infinitely many deficient j: a weight-1 word yields a genus-0 conic with infinitely many rational points.';
        }else if(delta>=3){
          finite=true;
          msg='Only finitely many deficient j: δ = '+delta+' forces every detecting quotient to have genus ≥ '+(delta-1)+'.';
        }else if(badPairs.length){
          finite=false;
          msg='Infinitely many deficient j: weight-2 word '+badPairs[0]+' has ratio outside {−3, −1, −1/3}, giving positive rank.';
        }else{
          finite=true;
          msg='Only finitely many deficient j: every weight-2 word has ratio in {−3, −1, −1/3}, giving rank-0 elliptic curves.';
        }
        result.className='figure-result '+(finite?'figure-cool':'figure-warm');
        result.textContent=msg;
      }

      current={
        save:()=>({scene,presetIdx,marks:[...marks],rows:rows.map(r=>[...r])}),
        restore:s=>{
          presetIdx=s.presetIdx;
          marks=[...s.marks];
          rows=s.rows.map(r=>[...r]);
          draw();
        }
      };
      draw();
    }

    function runCorrespondence(){
      let selected=0;
      const rowsEl=el('rows');
      const btns=SIGN_ROWS.map((r,i)=>{
        const b=element('button',r.label);
        b.type='button';
        b.dataset.row=String(i);
        b.onclick=()=>{selected=i;draw();};
        rowsEl.append(b);
        return b;
      });

      const leftY=[46,90,134,178];
      const rightPts=[
        {pos:0,sign:1,y:40,label:'(x₁, +)'},
        {pos:0,sign:-1,y:68,label:'(x₁, −)'},
        {pos:1,sign:1,y:100,label:'(x₂, +)'},
        {pos:1,sign:-1,y:128,label:'(x₂, −)'},
        {pos:2,sign:1,y:160,label:'(x₃, +)'},
        {pos:2,sign:-1,y:188,label:'(x₃, −)'},
      ];

      function draw(){
        btns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
        const z=SIGN_ROWS[selected];
        const chosenRight=rightPts.filter(pt=>z.signs[pt.pos]===pt.sign);
        const mult=[0,0,0,0];
        const edges=[];

        // Return arrows (from each of the 3 chosen signed points back to every row agreeing there)
        chosenRight.forEach(pt=>{
          SIGN_ROWS.forEach((row,ri)=>{
            if(row.signs[pt.pos]===pt.sign){
              mult[ri]+=1;
              if(ri!==selected){
                edges.push('<path class="p9-return" d="M252 '+pt.y+' C200 '+pt.y+', 180 '+leftY[ri]+', 124 '+leftY[ri]+'"/>');
              }
            }
          });
        });

        // Outward arrows (3 from selected row to chosenRight; also serve as the 3 self-returns)
        chosenRight.forEach(pt=>{
          edges.push('<path class="p9-outward" d="M124 '+leftY[selected]+' C180 '+leftY[selected]+', 200 '+pt.y+', 252 '+pt.y+'"/>');
        });

        const leftNodes=SIGN_ROWS.map((row,ri)=>{
          const active=ri===selected;
          return '<g class="p9-node'+(active?' active':'')+'">'+
            '<rect x="30" y="'+(leftY[ri]-14)+'" width="92" height="28" rx="4"/>'+
            '<text x="76" y="'+(leftY[ri]+4)+'" text-anchor="middle">'+row.label+'</text>'+
            '<text class="p9-mult" text-anchor="end" x="25" y="'+(leftY[ri]+4)+'">×'+mult[ri]+'</text>'+
            '</g>';
        }).join('');

        const rightNodes=rightPts.map(pt=>{
          const hit=z.signs[pt.pos]===pt.sign;
          return '<g class="p9-pt'+(hit?' hit':'')+'">'+
            '<rect x="254" y="'+(pt.y-11)+'" width="94" height="22" rx="4"/>'+
            '<text x="301" y="'+(pt.y+4)+'" text-anchor="middle">'+pt.label+'</text>'+
            '</g>';
        }).join('');

        const svg=el('bipartite');
        svg.innerHTML=
          '<text class="p9-col" x="76" y="15" text-anchor="middle"><tspan font-style="italic">X</tspan><tspan class="p9-sub" font-style="italic" dy="3">H</tspan><tspan dy="-3"> (4 choices)</tspan></text>'+
          '<text class="p9-col" x="301" y="15" text-anchor="middle"><tspan font-style="italic">Y</tspan><tspan class="p9-sub" font-style="italic" dy="3">c</tspan><tspan dy="-3"> (6 signed pts)</tspan></text>'+
          edges.join('')+leftNodes+rightNodes;
        svg.setAttribute('aria-label','Oriented row '+z.label+' maps to 3 signed points and returns with multiplicities '+mult.join(', ')+'.');

        el('counts').innerHTML=
          '<span>Outward <i>A</i>(<i>z</i>): <b>3</b> points</span>'+
          '<span>Return <i>BA</i>(<i>z</i>): <b>6</b> arrows (×3 on <i>z</i>, ×1 on each other)</span>';
        result.className='figure-result figure-cool';
        result.innerHTML='BA('+z.label+') = 3·'+z.label+' + sum of other 3 rows = 2z + f*(f(z)), so BA = [2] on Jac(<i>X</i><sub><i>H</i></sub>).';
      }

      current={
        save:()=>({scene,selected}),
        restore:s=>{selected=s.selected;draw();}
      };
      draw();
    }

    if(scene==='ratios')runRatios();
    else runCorrespondence();
  }

  return {show,save:()=>current?.save(),restore(scene,s){if(s&&s.scene===scene)current?.restore(s);}};
}
